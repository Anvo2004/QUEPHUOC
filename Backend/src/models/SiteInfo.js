const mongoose = require("mongoose");

// Singleton — 1 document chứa thông tin liên hệ UBND xã + nội dung OA/banner
// chuyển đổi số hiển thị ở trang chủ và trang Liên hệ.
const siteInfoSchema = new mongoose.Schema({
  contact: { type: mongoose.Schema.Types.Mixed, default: {} }, // { officeName, address, phone, hotline, email, website, workHours }
  zaloOA: { type: mongoose.Schema.Types.Mixed, default: {} }, // { name, description }
  digitalTransform: { type: mongoose.Schema.Types.Mixed, default: {} }, // { title, tags }
  // Nhận diện xã hiển thị trong MiniApp — MiniApp KHÔNG hardcode tên xã/tỉnh, mọi chuỗi đều đọc từ đây.
  // { appName, shortName, unitType ("xã"|"phường"), communeName, province, provinceShort, badge, mapUrl, logoUrl }
  branding: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Nội dung trang Dịch vụ: { eyebrow, heading, stats: [{ value, label }], steps: [string] }
  servicesGuide: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Trợ lý Công dân số (chatbot Chative): { chativeChannel, topics: [string] }
  assistant: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Liên kết dùng trong MiniApp: { traCuuHoSo } — trang tra cứu hồ sơ TTHC khi quét QR mã hồ sơ
  links: { type: mongoose.Schema.Types.Mixed, default: {} },
  // branding.heroImages: [url] — ảnh đầu trang chạy luân phiên (trống = ảnh có sẵn trong app)
  // branding.logoWidth/logoHeight (px, đầu Trang chủ), branding.logoShape ("round"|"free") —
  // kích thước + kiểu khung logo, đổi qua /api/site-logo (routes/siteLogo.js)
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("SiteInfo", siteInfoSchema);
