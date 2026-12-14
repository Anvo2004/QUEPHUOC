// Dựng nội dung trang Văn hóa + Du lịch của MiniApp từ tin THẬT đã cào về
// collection News (cổng quephuoc.danang.gov.vn), kèm ảnh và link bài gốc.
// Cổng xã chưa có mục "Giới thiệu chung"/"Đất và người" đầy đủ (ghi "Đang cập
// nhật"), nên chỉ dùng bài có thật — KHÔNG bịa địa danh/di tích. Bản Quế Phước
// (fork từ Quế Phước 2026-12-13): tên di tích/lễ hội lấy từ tiêu đề tin thật
// thay vì hardcode; các regex chọn tin (lễ hội, stem...) cần rà lại theo tin thật của xã. Khi xã bổ sung
// nội dung, sửa qua AdminWeb hoặc chạy lại script này sau khi cào tin mới.
//
// Cần chạy trước: đồng bộ tin (Backend chạy hoặc newsScrapeService.syncNews()).
// Usage: node scripts/seed-van-hoa-du-lich.js   (ghi đè hoatDong/diSan/diemNoiBat/
// tinTuc của VanHoa và diemNoiBat/diemThamQuan của DuLich; giữ nguyên title/subtitle
// nếu đã chỉnh tay.)
const mongoose = require("mongoose");
const config = require("../src/config");
const News = require("../src/models/News");
const VanHoa = require("../src/models/VanHoa");
const DuLich = require("../src/models/DuLich");

const SOURCE = "Cổng TTĐT xã Quế Phước";
const ADDRESS = "Xã Quế Phước, TP Đà Nẵng";

const short = (s, n = 140) => (s.length > n ? `${s.slice(0, n).trimEnd()}…` : s);
// Tiêu đề cổng viết HOA toàn bộ → chuyển về dạng câu cho dễ đọc.
const sentenceCase = (t) => {
  const letters = t.replace(/[^A-Za-zÀ-ỹ]/g, "");
  if (!letters || letters !== letters.toUpperCase()) return t;
  const lower = t.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

const pick = (list, re) => list.find((n) => re.test(n.title));

async function main() {
  await mongoose.connect(config.mongoUri);
  const withImg = (q) => News.find({ ...q, imageUrl: { $ne: "" } }).sort({ nid: -1 }).lean();

  const vhNews = await withImg({ tag: "Văn hóa - Xã hội" });
  const diTich = await withImg({ tag: "Di tích" });
  const ocop = await withImg({ title: /ocop/i });
  if (!vhNews.length && !diTich.length) {
    throw new Error("Chưa có tin trong collection News — hãy đồng bộ tin tức trước.");
  }

  const toId = (n) => `news-${n.nid}`;
  const tinTuc = vhNews.slice(0, 8).map((n) => ({
    id: toId(n),
    tag: n.tag,
    date: n.date || "",
    title: sentenceCase(n.title),
    summary: short(n.summary, 180),
    source: SOURCE,
    image: n.imageUrl,
    link: n.link,
  }));

  const leHoi = pick(vhNews, /lễ hội/i);
  const lienHoan = pick(vhNews, /giai điệu mùa xuân/i);
  const stem = pick(vhNews, /stem/i);
  const hoiTrai = pick(vhNews, /hội trại/i);
  const hoatDong = [leHoi, lienHoan, stem, hoiTrai].filter(Boolean).map((n) => ({
    id: toId(n),
    icon: "🎭",
    title: sentenceCase(n.title),
    desc: short(n.summary, 200),
    image: n.imageUrl,
  }));

  const diSan = diTich.map((n) => ({
    id: toId(n),
    icon: "🏛️",
    title: sentenceCase(n.title),
    subtitle: "Di tích lịch sử",
    desc: n.summary,
    address: ADDRESS,
    image: n.imageUrl,
  }));

  const diemNoiBatVH = [
    ...diTich.map((n) => ({ id: toId(n), icon: "🏛️", name: sentenceCase(n.title), title: sentenceCase(n.title), desc: n.summary, address: ADDRESS, image: n.imageUrl })),
    ...(leHoi ? [{ id: toId(leHoi), icon: "🎎", name: sentenceCase(leHoi.title), title: sentenceCase(leHoi.title), desc: short(leHoi.summary, 260), address: ADDRESS, image: leHoi.imageUrl }] : []),
  ];

  await VanHoa.findOneAndUpdate(
    {},
    {
      $set: {
        subtitle: "Đời sống văn hóa, lễ hội và di tích lịch sử của xã Quế Phước",
        hoatDong,
        diSan,
        diemNoiBat: diemNoiBatVH,
        tinTuc,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  // Du lịch: chỉ những điểm/sự kiện có bài thật. Hội chợ OCOP là sự kiện giới thiệu
  // sản phẩm địa phương (không phải điểm tham quan cố định) → để ở "nổi bật".
  const ocopNews = ocop[0];
  const diemNoiBatDL = [
    ...diTich.map((n) => ({ id: toId(n), icon: "🏛️", title: sentenceCase(n.title), subtitle: "Di tích lịch sử", image: n.imageUrl })),
    ...(leHoi ? [{ id: toId(leHoi), icon: "🎎", title: sentenceCase(leHoi.title), subtitle: "Lễ hội truyền thống", image: leHoi.imageUrl }] : []),
    ...(ocopNews ? [{ id: toId(ocopNews), icon: "🛍️", title: sentenceCase(ocopNews.title), subtitle: "Sản phẩm đặc trưng địa phương", image: ocopNews.imageUrl }] : []),
  ];
  const diemThamQuan = [
    ...diTich.map((n) => ({ id: toId(n), title: sentenceCase(n.title), desc: short(n.summary, 260), address: ADDRESS, image: n.imageUrl, link: n.link })),
    ...(leHoi ? [{ id: toId(leHoi), title: sentenceCase(leHoi.title), desc: short(leHoi.summary, 260), address: ADDRESS, image: leHoi.imageUrl, link: leHoi.link }] : []),
    ...(ocopNews ? [{ id: toId(ocopNews), title: sentenceCase(ocopNews.title), desc: short(ocopNews.summary, 260), address: ADDRESS, image: ocopNews.imageUrl, link: ocopNews.link }] : []),
  ];

  await DuLich.findOneAndUpdate(
    {},
    {
      $set: {
        subtitle: "Di tích, lễ hội và sản phẩm đặc trưng của xã Quế Phước",
        diemNoiBat: diemNoiBatDL,
        diemThamQuan,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );

  console.log(
    `VanHoa: ${hoatDong.length} hoạt động, ${diSan.length} di sản, ${diemNoiBatVH.length} điểm nổi bật, ${tinTuc.length} tin (có ảnh).`
  );
  console.log(`DuLich: ${diemNoiBatDL.length} nổi bật, ${diemThamQuan.length} điểm tham quan (có ảnh).`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
