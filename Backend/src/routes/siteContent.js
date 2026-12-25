const express = require("express");
const DanSo = require("../models/DanSo");
const DuLich = require("../models/DuLich");
const VanHoa = require("../models/VanHoa");
const SiteInfo = require("../models/SiteInfo");
const { requireRole } = require("../middleware/auth");
const siteIdentity = require("../services/siteIdentity");
const linkPolicy = require("../utils/linkPolicy");

const router = express.Router();

const WRITE_ROLES = ["superadmin", "dept_leader", "officer"];

// Mỗi mục dưới đây là singleton (chỉ 1 document) — sửa bằng cách PUT nguyên
// object mới đè lên document hiện có (upsert), không có :id vì chỉ có 1 bản ghi.
function singletonRoutes(path, Model, onSave, prepare) {
  router.get(path, async (req, res) => {
    const doc = (await Model.findOne().lean()) || {};
    res.json(doc);
  });

  router.put(path, requireRole(...WRITE_ROLES), async (req, res) => {
    const { _id, ...body } = req.body;
    if (prepare) await prepare(body);
    const doc = await Model.findOneAndUpdate(
      {},
      { ...body, updatedAt: new Date() },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    if (onSave) onSave();
    res.json(doc);
  });
}

singletonRoutes("/dan-so", DanSo);
singletonRoutes("/du-lich", DuLich);
singletonRoutes("/van-hoa", VanHoa);
// Đổi tên/địa danh xã → các lời nhắn Zalo, payload 1022... dùng ngay tên mới.
// Ảnh banner Trang chủ (branding.heroImages) chỉ đổi qua /api/hero-images, logo + kích thước
// logo (branding.logoUrl/logoWidth/logoHeight/logoShape) chỉ đổi qua /api/site-logo — giữ
// nguyên giá trị đang có trong DB, để nút "Lưu thay đổi" của trang Nội dung MiniApp (gửi cả
// khối branding, có thể là bản cũ đã mở từ trước) không ghi đè ảnh/logo vừa sửa.
const MANAGED_BRANDING_KEYS = ["heroImages", "logoUrl", "logoWidth", "logoHeight", "logoShape"];
async function keepManagedBranding(body) {
  if (!body.branding || typeof body.branding !== "object") return;
  const cur = await SiteInfo.findOne().select("branding").lean();
  const stored = cur?.branding || {};
  body.branding = { ...body.branding };
  for (const key of MANAGED_BRANDING_KEYS) {
    if (stored[key] !== undefined) body.branding[key] = stored[key];
    else delete body.branding[key];
  }
}

singletonRoutes(
  "/site-info",
  SiteInfo,
  () => {
    siteIdentity.invalidate();
    linkPolicy.invalidate(); // links.allowedDomains
  },
  keepManagedBranding
);

module.exports = router;
