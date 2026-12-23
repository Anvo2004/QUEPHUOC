import { openWebview } from "zmp-sdk/apis";

// ============================================================
// Mở trang web ngoài Mini App — CHỈ cho phép tên miền được Zalo chấp thuận.
//
// Chính sách kiểm duyệt Zalo Mini App (mục 4.1 "Điều hướng liên kết trang thứ 3",
// go.zalo.me/cskiemduyetZMA): Mini App loại hình Cơ quan Nhà nước chỉ được điều hướng
// tới trang có tên miền .gov.vn, hoặc trang có chủ thể đăng ký tên miền là cơ quan nhà
// nước (kể cả báo đài địa phương) / đã được Zalo chấp thuận. Bản 2026-12 bị từ chối vì
// icon "DaNang AI" mở danangai.1022.vn.
//
// - Mặc định: mọi tên miền *.gov.vn.
// - Thêm tên miền khác (đã xác minh đủ điều kiện): AdminWeb → Nội dung MiniApp →
//   "Liên kết" → "Tên miền khác được phép mở" (SiteInfo.links.allowedDomains), nạp vào
//   đây qua setAllowedDomains() trong data/site-context.jsx. KHÔNG ghi cứng ở code.
// - Liên kết không thuộc danh sách: không mở, chỉ báo cho người dùng; các icon/mục có
//   link như vậy bị ẩn khỏi danh sách (filterAllowedLinks).
//
// Trong Zalo Mini App, thẻ <a target="_blank"> không mở được trang ngoài — webview của
// Mini App chặn điều hướng đó. Phải dùng API openWebview của SDK (ngoài Zalo, VD khi
// đang chạy `vite dev` trong trình duyệt thường, API này không có nên fallback sang
// window.open).
// ============================================================

let extraDomains = [];

/** Nhận danh sách tên miền thêm (mảng hoặc chuỗi nhiều dòng / cách nhau bởi dấu phẩy). */
export function setAllowedDomains(list) {
  const arr = Array.isArray(list) ? list : String(list || "").split(/[\s,;]+/);
  extraDomains = arr
    .map((d) =>
      String(d || "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/[/?#].*$/, "")
        .replace(/^\*\./, "")
        .replace(/^www\./, "")
    )
    .filter(Boolean);
}

const matches = (host, domain) => host === domain || host.endsWith(`.${domain}`);

/** true nếu URL là trang ngoài được phép mở (https/http, tên miền .gov.vn hoặc trong danh sách thêm). */
export function isAllowedUrl(url) {
  let u;
  try {
    u = new URL(String(url || "").trim());
  } catch {
    return false;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  const host = u.hostname.toLowerCase();
  return matches(host, "gov.vn") || extraDomains.some((d) => matches(host, d));
}

/** Bỏ các mục có link ngoài không được phép (mục chỉ có path nội bộ luôn giữ). */
export function filterAllowedLinks(items, key = "href") {
  return (items || []).filter((it) => !it || !it[key] || isAllowedUrl(it[key]));
}

let toastTimer = 0;
function showNotice(message) {
  if (typeof document === "undefined") return;
  let el = document.getElementById("qp-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "qp-toast";
    el.className = "qp-toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.display = "block";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.style.display = "none";
  }, 3200);
}

/** Mở trang ngoài nếu được phép; trả về true nếu đã mở. */
export function openExternal(url) {
  if (!url) return false;
  // openWebview từ chối URL http:// (không secure) dù trang đích có redirect
  // sang https — link cào tin đôi khi ở dạng http nên phải ép https trước khi mở,
  // nếu không openWebview reject và window.open cũng vô hiệu trong app Zalo thật.
  const safeUrl = String(url).trim().replace(/^http:\/\//i, "https://");
  if (!isAllowedUrl(safeUrl)) {
    showNotice("Liên kết này không thuộc trang của cơ quan nhà nước nên không mở được trong ứng dụng.");
    return false;
  }
  openWebview({ url: safeUrl, config: { style: "normal" } }).catch(() => {
    window.open(safeUrl, "_blank");
  });
  return true;
}
