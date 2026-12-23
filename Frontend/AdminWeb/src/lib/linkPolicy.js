// Cùng quy tắc với Backend/src/utils/linkPolicy.js và MiniApp/src/utils/open-external.js:
// Mini App Cơ quan Nhà nước chỉ được mở trang .gov.vn, hoặc tên miền cán bộ đã khai báo ở
// Nội dung MiniApp → "Liên kết dùng trong app" → "Tên miền khác được phép mở"
// (chính sách kiểm duyệt Zalo 4.1). Dùng để cảnh báo ngay khi nhập, Backend vẫn chặn lại.
export function normalizeDomains(list) {
  const arr = Array.isArray(list) ? list : String(list || '').split(/[\s,;]+/)
  return arr
    .map((d) =>
      String(d || '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/[/?#].*$/, '')
        .replace(/^\*\./, '')
        .replace(/^www\./, '')
        .replace(/^\.+/, ''),
    )
    .filter(Boolean)
}

export function isAllowedExternalUrl(url, extra = []) {
  let host
  try {
    const u = new URL(String(url).trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    host = u.hostname.toLowerCase()
  } catch {
    return false
  }
  if (host === 'gov.vn' || host.endsWith('.gov.vn')) return true
  return normalizeDomains(extra).some((d) => host === d || host.endsWith(`.${d}`))
}
