// Nạp 10 thôn của xã Quế Phước (danh sách ở seed-site-content.js) vào DB đã có
// dữ liệu (seed-site-content bỏ qua nếu collection không rỗng). Upsert theo tên,
// an toàn để chạy lại: chỉ $set tên + thứ tự, KHÔNG ghi đè bí thư/thôn trưởng/
// số hộ/dân số đã nhập qua API /api/thon-xom. Usage: node scripts/seed-villages.js
const mongoose = require("mongoose");
const config = require("../src/config");
const Village = require("../src/models/Village");

const { VILLAGES } = require("./seed-site-content");

async function main() {
  await mongoose.connect(config.mongoUri);
  for (const [i, { ten }] of VILLAGES.entries()) {
    await Village.updateOne(
      { ten },
      { $set: { ten, thuTu: i + 1, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  }
  const items = await Village.find().sort({ thuTu: 1, ten: 1 }).lean();
  console.log(`Có ${items.length} thôn:`, items.map((v) => `${v.thuTu}. ${v.ten}`).join(", "));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
