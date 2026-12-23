const SiteInfo = require("../models/SiteInfo");

// Chính sách kiểm duyệt Zalo Mini App (mục 4.1 "Điều hướng liên kết trang thứ 3",
// go.zalo.me/cskiemduyetZMA): Mini App của Cơ quan Nhà nước chỉ được mở liên kết tới tên
// miền .gov.vn, hoặc tên miền có chủ thể đăng ký là CQNN (kể cả báo đài địa phương) / đã
// được Zalo chấp thuận. Lịch sử từ chối: "DaNang AI" (danangai.1022.vn), "Cổng dữ liệu"
// (congdulieu.vn); 2026-12 lại bị từ chối vì DaNang AI mở danangai.1022.vn.
//
// Tên miền thêm (không đuôi .gov.vn, đã xác minh chủ thể) do cán bộ khai báo ở AdminWeb →
// Nội dung MiniApp → "Liên kết dùng trong app" → "Tên miền khác được phép mở"
// (SiteInfo.links.allowedDomains). MiniApp đọc cùng danh sách đó (utils/open-external.js).
// Biến môi trường ALLOWED_LINK_DOMAINS cũ KHÔNG còn dùng (để cán bộ tự quản lý, và để
// tên miền đã từng bị Zalo từ chối không còn được mở chỉ vì còn sót trong .env).

const TTL_MS = 60 * 1000;
let cache = null;
let cachedAt = 0;

function normalizeDomains(list) {
  const arr = Array.isArray(list) ? list : String(list || "").split(/[\s,;]+/);
  return arr
    .map((d) =>
      String(d || "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/[/?#].*$/, "")
        .replace(/^\*\./, "")
        .replace(/^www\./, "")
        .replace(/^\.+/, "")
    )
    .filter(Boolean);
}

/** Danh sách tên miền thêm (đã chuẩn hoá), cache 60 giây; site-info PUT gọi invalidate(). */
async function getAllowedDomains() {
  if (cache && Date.now() - cachedAt < TTL_MS) return cache;
  try {
    const info = await SiteInfo.findOne().select("links").lean();
    cache = normalizeDomains(info?.links?.allowedDomains);
    cachedAt = Date.now();
  } catch (err) {
    console.error("[linkPolicy] Không đọc được SiteInfo:", err.message);
    if (!cache) return [];
  }
  return cache;
}

function invalidate() {
  cache = null;
  cachedAt = 0;
}

/** Kiểm tra đồng bộ với danh sách tên miền thêm đã lấy sẵn (getAllowedDomains()). */
function isAllowedExternalUrl(url, extra = []) {
  let host;
  try {
    const u = new URL(String(url));
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  if (host === "gov.vn" || host.endsWith(".gov.vn")) return true;
  return extra.some((d) => host === d || host.endsWith(`.${d}`));
}

/** Bản async: tự lấy danh sách tên miền thêm. */
async function checkExternalUrl(url) {
  return isAllowedExternalUrl(url, await getAllowedDomains());
}

module.exports = { isAllowedExternalUrl, checkExternalUrl, getAllowedDomains, normalizeDomains, invalidate };
