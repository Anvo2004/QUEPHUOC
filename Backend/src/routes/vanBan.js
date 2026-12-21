const express = require("express");
const mongoose = require("mongoose");
const VanBan = require("../models/VanBan");
const vanBanService = require("../services/vanBanService");
const { requireRole } = require("../middleware/auth");

const router = express.Router();

const WRITE_ROLES = ["superadmin", "dept_leader", "officer"];
const CATEGORIES = VanBan.schema.path("category").enumValues;

// Văn bản nhập tay ở AdminWeb (song song với cào tự động từ cổng TTĐT khi có
// VAN_BAN_SOURCE_URL) — để mục "Văn bản - Chính sách" trên MiniApp không phụ thuộc
// hoàn toàn vào cổng xã.
function pick(body) {
  const title = String(body.title || "").trim();
  const detailUrl = String(body.detailUrl || "").trim();
  const ngay = body.ngayBanHanh ? new Date(body.ngayBanHanh) : null;
  return {
    title,
    detailUrl,
    soHieu: String(body.soHieu || "").trim(),
    ngayBanHanh: ngay && !Number.isNaN(ngay.getTime()) ? ngay : null,
    category: CATEGORIES.includes(body.category) ? body.category : "khac",
    source: String(body.source || "").trim(),
  };
}

function validate(doc) {
  if (!doc.title) return "Thiếu tên văn bản";
  if (!/^https?:\/\//i.test(doc.detailUrl)) return "Link văn bản phải bắt đầu bằng http:// hoặc https://";
  return null;
}

const duplicateError = (err) =>
  err && err.code === 11000 ? "Link văn bản này đã có trong danh sách" : null;

router.get("/", async (req, res) => {
  const items = await VanBan.find().sort({ ngayBanHanh: -1, crawledAt: -1 }).limit(1000).lean();
  res.json({ items });
});

router.post("/", requireRole(...WRITE_ROLES), async (req, res) => {
  const doc = pick(req.body);
  const error = validate(doc);
  if (error) return res.status(400).json({ error });
  try {
    const item = await VanBan.create({ ...doc, crawledAt: new Date() });
    res.json({ item });
  } catch (err) {
    const dup = duplicateError(err);
    if (dup) return res.status(400).json({ error: dup });
    throw err;
  }
});

router.put("/:id", requireRole(...WRITE_ROLES), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
  const doc = pick(req.body);
  const error = validate(doc);
  if (error) return res.status(400).json({ error });
  try {
    const item = await VanBan.findByIdAndUpdate(req.params.id, doc, { new: true });
    if (!item) return res.status(404).json({ error: "Not found" });
    res.json({ item });
  } catch (err) {
    const dup = duplicateError(err);
    if (dup) return res.status(400).json({ error: dup });
    throw err;
  }
});

router.delete("/:id", requireRole(...WRITE_ROLES), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Not found" });
  await VanBan.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

router.post("/sync", requireRole("superadmin"), async (req, res) => {
  const count = await vanBanService.syncVanBan();
  res.json({ ok: true, count });
});

module.exports = router;
