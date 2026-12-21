// Tên/địa điểm của xã dùng phía server (lời nhắn Zalo, payload gửi Cổng 1022, tác
// giả bài viết OA, trang điều khoản...) — lấy từ SiteInfo (AdminWeb → "Nội dung
// MiniApp"), KHÔNG ghi cứng trong code. Chưa có dữ liệu thì các chuỗi là "" để
// nơi gọi tự bỏ qua, không gửi tên xã sai đi.
//
// Cache ngắn trong bộ nhớ để không truy vấn DB mỗi lần gửi tin; siteContent PUT
// gọi invalidate() để đổi có hiệu lực ngay.
const SiteInfo = require("../models/SiteInfo");

const TTL_MS = 60 * 1000;
let cache = null;
let cachedAt = 0;

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");
const str = (v) => (typeof v === "string" ? v.trim() : "");

function derive(info) {
  const b = info?.branding || {};
  const c = info?.contact || {};
  const unit = str(b.unitType);
  const name = str(b.communeName);
  const phrase = name ? `${unit ? `${unit} ` : ""}${name}` : ""; // "xã ..."
  const province = str(b.province);
  return {
    appName: str(b.appName),
    communeName: name,
    phrase,
    title: cap(phrase), // "Xã ..."
    office: str(c.officeName) || (phrase ? `UBND ${phrase}` : ""),
    province,
    provinceShort: str(b.provinceShort) || province,
    // "Xã ..., Thành phố ..." — vị trí chung của xã khi người dân không ghim vị trí.
    location: [cap(phrase), province].filter(Boolean).join(", "),
    address: str(c.address),
  };
}

async function getSiteIdentity() {
  if (cache && Date.now() - cachedAt < TTL_MS) return cache;
  try {
    const info = await SiteInfo.findOne().select("branding contact").lean();
    cache = derive(info);
    cachedAt = Date.now();
  } catch (err) {
    console.error("[siteIdentity] Không đọc được SiteInfo:", err.message);
    if (!cache) return derive(null);
  }
  return cache;
}

function invalidate() {
  cache = null;
  cachedAt = 0;
}

module.exports = { getSiteIdentity, invalidate, derive };
