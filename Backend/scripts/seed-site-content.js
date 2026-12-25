// Seeds the Village/DanSo/DuLich/VanHoa/SiteInfo collections with the content
// that used to live in MiniApp/src/data/*.js before those pages moved to
// fetching from the DB. Safe to re-run — skips any collection that already
// has data, so this is the source of truth for reconstructing this content on
// a fresh DB (e.g. disaster recovery, a new environment) instead of it only
// existing wherever it was manually seeded. Usage: node scripts/seed-site-content.js
//
// Nguồn số liệu: trang "Giới thiệu chung" của cổng TTĐT
// https://quephuoc.danang.gov.vn/gioi-thieu/gioi-thieu-chung (đọc 2026-12-14).
// Mục nào cổng chưa có (văn hóa, du lịch, số hộ, lãnh đạo thôn...) để trống/null
// tới khi UBND xã cung cấp — KHÔNG suy đoán. Xem docs/SETUP_CHECKLIST.md mục "Nội dung".
const mongoose = require("mongoose");
const config = require("../src/config");
const Village = require("../src/models/Village");
const DanSo = require("../src/models/DanSo");
const DuLich = require("../src/models/DuLich");
const VanHoa = require("../src/models/VanHoa");
const SiteInfo = require("../src/models/SiteInfo");

// 10 thôn hiện hành sau sắp xếp — UBND xã cung cấp 2026-12-20 (trang "Giới thiệu
// chung" của cổng TTĐT còn liệt kê 13 thôn cũ, KHÔNG dùng). Bí thư/thôn trưởng/mặt
// trận, số hộ, dân số: chưa có, xem docs/SETUP_CHECKLIST.md. DB đã có thôn thì
// chạy scripts/seed-villages.js (upsert theo tên) thay vì script này.
const VILLAGES = [
  "Ninh Khánh",
  "Mậu Long",
  "Khánh Bình",
  "Phú Gia",
  "Tứ Trung",
  "Thạch Bích",
  "Tứ Nhũ",
  "Phước Hội",
  "Bình Yên",
  "Xuân Hòa",
].map((ten) => ({ ten }));

// Nguồn: cổng TTĐT xã — "Diện tích tự nhiên: 359,11 km2", "Quy mô dân số:
// 14.162 người (7/2025)"; 10 thôn theo tin bầu cử trưởng thôn 29/11/2026.
// Mục chưa có số liệu để null (MiniApp hiện "—").
const DAN_SO = {
  tongDanSo: 14162,
  dienTichKm2: 359.11,
  soThon: 10,
  hoDan: null,
  gioiTinh: null,
  doTuoi: null,
};

// TODO: nội dung du lịch thật của xã Quế Phước. Cấu trúc mỗi mục:
//   diemNoiBat:   { id, icon, title, subtitle, image? }
//   diemThamQuan: { id, title, desc, address, image?, link? }
const DU_LICH = {
  title: "Du lịch - Danh thắng",
  subtitle: "",
  diemNoiBat: [],
  diemThamQuan: [],
};

// TODO: nội dung văn hóa thật của xã Quế Phước. Cấu trúc mỗi mục:
//   hoatDong:   { id, icon, title, desc, image? }
//   diSan:      { id, icon, title, subtitle, image? }
//   diemNoiBat: { id, icon, name }
//   tinTuc:     { id, tag, date, title, summary, source, image?, link? }
const VAN_HOA = {
  title: "Văn hóa - Nghệ thuật",
  subtitle: "",
  hoatDong: [],
  diSan: [],
  diemNoiBat: [],
  tinTuc: [],
};

// Địa chỉ + email + website: footer & trang "Liên hệ" của cổng TTĐT
// (tiêu đề "Trang TTĐT Xã Quế Phước - Thành phố Đà Nẵng", kiểm tra 2026-12-14).
// Cổng KHÔNG công bố SĐT văn phòng (nhãn "Điện thoại:" để trống) → phone/hotline
// để trống. TODO: SĐT/hotline UBND, giờ làm việc, công an xã — UBND xã cung cấp
// (`policeStation: { name, address, phone }` hiện ở tab Liên hệ nếu có).
const SITE_INFO = {
  contact: {
    officeName: "UBND xã Quế Phước",
    address: "Thôn Bình Yên, xã Quế Phước, thành phố Đà Nẵng",
    phone: "",
    hotline: "",
    email: "ubndxaquephuoc@danang.gov.vn",
    website: "quephuoc.danang.gov.vn",
    workHours: "",
    // Trụ sở khối Mặt trận, đoàn thể (theo trang Giới thiệu chung).
    matTranAddress: "Thôn Tứ Trung, xã Quế Phước, thành phố Đà Nẵng",
    // Chủ tịch UBND xã (công bố trên trang Giới thiệu chung). Số này là số cá nhân
    // — KHÔNG dùng làm hotline của xã khi chưa được UBND đồng ý.
    chairman: { name: "Tào Thị Tố Điểm", title: "Chủ tịch UBND xã", phone: "0345779757" },
    // Thành lập trên cơ sở nhập 3 xã (theo trang Giới thiệu chung).
    sapXepTu: "Xã Quế Lâm, xã Phước Ninh, xã Ninh Phước",
  },
  branding: {
    appName: "Quế Phước Số", // trùng tên đăng ký trên Zalo Mini App Console (công văn đề nghị phê duyệt)
    shortName: "Quế Phước kết nối số",
    unitType: "xã",
    communeName: "Quế Phước",
    province: "Thành phố Đà Nẵng", // xác nhận từ cổng quephuoc.danang.gov.vn (2026-12-13)
    provinceShort: "Đà Nẵng",
    badge: "Chính quyền số",
    // TODO: kiểm tra Bản đồ số Đà Nẵng lọc đúng địa giới xã Quế Phước (trang có phản hồi, chưa xác nhận nội dung).
    mapUrl: "https://bando.danang.gov.vn/?ward=Qu%E1%BA%BF%20Ph%C6%B0%E1%BB%9Bc",
    logoUrl: "", // để trống = dùng logo đóng gói sẵn trong MiniApp
    // Kích thước logo ở đầu Trang chủ (px) + kiểu khung — đổi ở AdminWeb → khung "Logo MiniApp".
    logoWidth: 60,
    logoHeight: 60,
    logoShape: "round",
    // Trung tâm xã — điểm đại diện ranh giới hành chính "Xã Quế Phước" trên
    // OpenStreetMap (relation 19337513, Nominatim 2026-12-13). Dùng cho quả địa cầu
    // + bản đồ ranh giới ở trang đăng nhập AdminWeb.
    latitude: 15.6415045,
    longitude: 107.9862948,
    boundarySearch: "Xã Quế Phước, Đà Nẵng",
  },
  servicesGuide: {
    eyebrow: "Mức độ 4 · Nộp hồ sơ 24/7",
    heading: "Dịch vụ công trực tuyến",
    stats: [
      { value: "100%", label: "Mức độ 4" },
      { value: "24/7", label: "Trực tuyến" },
    ],
    steps: [
      "Chọn dịch vụ cần thực hiện bên dưới",
      "Đăng nhập bằng tài khoản VNeID hoặc CCCD",
      "Điền thông tin và nộp hồ sơ trực tuyến",
      "Nhận kết quả qua bưu điện hoặc tải về",
    ],
  },
  zaloOA: {
    // ID OA "Xã Quế Phước - Tp Đà Nẵng" (theo công văn đề nghị phê duyệt Zalo Mini App;
    // trùng sender.id trong webhook — kiểm tra lại khi nối OA).
    id: "3464948016957654453",
    name: "Zalo OA xã Quế Phước",
    description: "Nhận thông báo, tin tức mới nhất từ chính quyền.",
  },
  digitalTransform: {
    // Chuyên mục "Chuyển đổi số" trên cổng TTĐT xã (kiểm tra 2026-12-14).
    href: "https://quephuoc.danang.gov.vn/chuyen-%C4%91oi-so",
    title: "Chuyển đổi số xã Quế Phước",
    tags: ["Chính quyền số", "Kinh tế số", "Xã hội số"],
  },
  // Trợ lý Công dân số: chatbot Chative (Danang AI) nhúng trong MiniApp. Để trống
  // chativeChannel = MiniApp báo "đang được cấu hình" thay vì nhúng chatbot.
  assistant: {
    chativeChannel: "s081f86e2-dc6e-4f92-817e-fadebacca36e",
    name: "Danang AI",
    topics: [
      "Thủ tục hành chính: giấy tờ cần chuẩn bị, lệ phí, thời gian giải quyết",
      "Nộp hồ sơ trực tuyến trên Cổng Dịch vụ công",
      "Thông tin, chính sách của thành phố Đà Nẵng",
    ],
  },
  // Liên kết ngoài dùng trong app (không phải icon "Tiện ích nhanh" — cái đó ở AppLink).
  links: {
    // Quét QR mã hồ sơ ở ô tìm kiếm trang chủ → mở trang tra cứu này.
    traCuuHoSo: "https://vpcp.dichvucong.gov.vn/p/home/dvc-tra-cuu-ho-so.html",
  },
};

module.exports = { VILLAGES, DAN_SO, DU_LICH, VAN_HOA, SITE_INFO };

async function main() {
  await mongoose.connect(config.mongoUri);
  console.log("Connected to MongoDB");

  const villageCount = await Village.countDocuments();
  if (villageCount === 0) {
    await Village.insertMany(VILLAGES.map((v, i) => ({ ...v, thuTu: i + 1 })));
    console.log(`Seeded ${VILLAGES.length} villages.`);
  } else {
    console.log(`Village collection already has ${villageCount} documents, skipping.`);
  }

  for (const [name, Model, data] of [
    ["DanSo", DanSo, DAN_SO],
    ["DuLich", DuLich, DU_LICH],
    ["VanHoa", VanHoa, VAN_HOA],
    ["SiteInfo", SiteInfo, SITE_INFO],
  ]) {
    const existing = await Model.findOne();
    if (existing) {
      console.log(`${name} already has a document, skipping.`);
    } else {
      await Model.create(data);
      console.log(`Seeded ${name}.`);
    }
  }

  await mongoose.disconnect();
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
