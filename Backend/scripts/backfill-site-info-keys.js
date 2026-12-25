// Bổ sung các khối SiteInfo mới (assistant, links...) cho DB đã seed từ trước —
// CHỈ ghi khối nào DB chưa có, không đè nội dung cán bộ đã sửa ở AdminWeb.
// Chạy 1 lần sau khi deploy bản MiniApp đọc các khối này từ SiteInfo
// (trước đây hardcode trong MiniApp). Usage: node scripts/backfill-site-info-keys.js
const mongoose = require("mongoose");
const config = require("../src/config");
const SiteInfo = require("../src/models/SiteInfo");
const { SITE_INFO } = require("./seed-site-content");

// Đường dẫn (có thể lồng "a.b") của các giá trị trước đây ghi cứng trong code,
// nay đọc từ SiteInfo. Chỉ ghi khi DB chưa có / đang rỗng.
const KEYS = [
  "assistant",
  "links",
  "branding.latitude",
  "branding.longitude",
  "branding.boundarySearch",
  "branding.logoWidth",
  "branding.logoHeight",
  "branding.logoShape",
];

const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
const isEmpty = (v) =>
  v === undefined || v === null || v === "" || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length);

async function main() {
  await mongoose.connect(config.mongoUri);
  const doc = await SiteInfo.findOne().lean();
  if (!doc) {
    console.log("Chưa có SiteInfo — chạy scripts/seed-site-content.js trước.");
  } else {
    const $set = {};
    for (const k of KEYS) {
      const def = get(SITE_INFO, k);
      if (isEmpty(get(doc, k)) && !isEmpty(def)) $set[k] = def;
    }
    if (Object.keys($set).length) {
      await SiteInfo.updateOne({ _id: doc._id }, { $set });
      console.log("Đã bổ sung:", Object.keys($set).join(", "));
    } else {
      console.log("SiteInfo đã có đủ các khối, không đổi gì.");
    }
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
