const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const config = require("../config");
const SiteInfo = require("../models/SiteInfo");
const { requireRole } = require("../middleware/auth");

// ============================================================
// Ảnh banner đầu Trang chủ MiniApp (chạy lần lượt, mỗi ảnh 5 giây) — AdminWeb →
// Nội dung MiniApp → khung "Ảnh banner Trang chủ".
//
// - Danh sách lưu ở SiteInfo.branding.heroImages (mảng link tuyệt đối, theo thứ tự hiển
//   thị). MiniApp đọc thẳng từ /api/public/site-info (components/ns/ns-scenes.jsx).
// - Mảng rỗng = "bộ ảnh mặc định": MiniApp dùng ảnh có sẵn trong app; bản sao của chúng
//   nằm ở public/brand/hero/mac-dinh-*.jpg để AdminWeb xem trước và để khi cán bộ bắt đầu
//   tuỳ chỉnh thì danh sách khởi đầu bằng đúng bộ mặc định.
// - Ảnh tải lên: AdminWeb đã thu nhỏ (1600px ngang, JPEG); Backend vẫn kiểm tra định dạng
//   thật (byte đầu file) và mã hoá lại JPEG ≤ 1600px để chắc chắn nhẹ. Lưu ở
//   public/images/banner/ (ngoài git, không bị git pull/npm ci đụng tới), phục vụ qua /images.
// - Mọi thao tác LƯU NGAY và trả lại trạng thái mới. Chỉ đổi danh sách qua các route
//   này — PUT /api/site-info giữ nguyên heroImages đang có (routes/siteContent.js).
// ============================================================

const MAX_IMAGES = 12;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_WIDTH = 1600;
const JPEG_QUALITY = 85;
const WRITE_ROLES = ["superadmin", "dept_leader", "officer"];

const PUBLIC_DIR = path.join(__dirname, "..", "..", "public");
const UPLOAD_DIR = path.join(PUBLIC_DIR, "images", "banner");
const DEFAULT_DIR = path.join(PUBLIC_DIR, "brand", "hero");

const base = () => (config.publicUrl || "").replace(/\/+$/, "");
const uploadUrlPrefix = () => `${base()}/images/banner/`;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: MAX_IMAGES },
});

class UserError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Các thao tác ghi chạy lần lượt (tránh 2 cán bộ thao tác cùng lúc làm lệch danh sách).
let queue = Promise.resolve();
const serial = (fn) => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

async function defaultImages() {
  try {
    const files = (await fs.readdir(DEFAULT_DIR)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
    return files.map((f) => `${base()}/brand/hero/${f}`);
  } catch {
    return [];
  }
}

async function readStored() {
  const doc = await SiteInfo.findOne().select("branding").lean();
  const list = doc?.branding?.heroImages;
  return Array.isArray(list) ? list.map((u) => String(u || "").trim()).filter(Boolean) : [];
}

async function state(req) {
  const stored = await readStored();
  const defaults = await defaultImages();
  return {
    images: stored.length ? stored : defaults,
    isDefault: stored.length === 0,
    defaultCount: defaults.length,
    max: MAX_IMAGES,
    canEdit: WRITE_ROLES.includes(req.user?.role),
  };
}

// Danh sách đang hiển thị (đang dùng bộ mặc định thì bắt đầu từ bộ mặc định).
async function currentList() {
  const stored = await readStored();
  return stored.length ? stored : defaultImages();
}

async function saveList(next, prev) {
  await SiteInfo.findOneAndUpdate(
    {},
    { $set: { "branding.heroImages": next, updatedAt: new Date() } },
    { upsert: true, setDefaultsOnInsert: true }
  );
  // Xoá file ảnh đã tải lên không còn dùng (ảnh mặc định trong brand/ không bao giờ xoá).
  const prefix = uploadUrlPrefix();
  for (const url of prev) {
    if (!next.includes(url) && url.startsWith(prefix)) {
      const file = path.basename(url);
      if (/^banner-[\w-]+\.jpg$/.test(file)) await fs.unlink(path.join(UPLOAD_DIR, file)).catch(() => {});
    }
  }
}

function detectType(buf) {
  if (!buf || buf.length < 12) return "";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return "";
}

async function storeImage(file) {
  if (!detectType(file.buffer)) {
    throw new UserError(`Tệp "${file.originalname || "ảnh"}" không phải ảnh JPG, PNG hoặc WEBP. Vui lòng chọn tệp ảnh khác.`);
  }
  const { createCanvas, loadImage } = require("@napi-rs/canvas");
  let img;
  try {
    img = await loadImage(file.buffer);
  } catch {
    throw new UserError(`Không đọc được ảnh "${file.originalname || ""}". Tệp có thể bị hỏng — vui lòng chọn ảnh khác.`);
  }
  const scale = Math.min(1, MAX_WIDTH / img.width);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff"; // PNG/WEBP trong suốt → nền trắng khi chuyển JPEG
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const out = await canvas.encode("jpeg", JPEG_QUALITY);
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `banner-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.jpg`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), out);
  return `${uploadUrlPrefix()}${name}`;
}

const router = express.Router();

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err instanceof UserError) return res.status(err.status).json({ error: err.message });
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? "Ảnh lớn hơn 8MB. Vui lòng chọn ảnh nhỏ hơn hoặc giảm kích thước ảnh rồi thử lại."
          : err.code === "LIMIT_FILE_COUNT"
          ? `Chỉ chọn tối đa ${MAX_IMAGES} ảnh mỗi lần.`
          : "Tệp tải lên không hợp lệ.";
      return res.status(400).json({ error: msg });
    }
    console.error("[heroImages]", err);
    res.status(500).json({ error: "Có lỗi khi lưu ảnh banner. Vui lòng thử lại." });
  }
};

// multer báo lỗi qua next(err) → gom về cùng chỗ xử lý lỗi tiếng Việt.
const withFiles = (mw) => (req, res, next) =>
  mw(req, res, (err) => (err ? handle(() => Promise.reject(err))(req, res) : next()));

router.get("/", handle(async (req, res) => res.json(await state(req))));

// Thêm ảnh: images[] (1..n), position = vị trí 1-based của ảnh đầu tiên (mặc định: cuối).
router.post(
  "/",
  requireRole(...WRITE_ROLES),
  withFiles(upload.array("images", MAX_IMAGES)),
  handle(async (req, res) => {
    const files = req.files || [];
    if (!files.length) throw new UserError("Chưa chọn ảnh nào.");
    await serial(async () => {
      const prev = await currentList();
      if (prev.length + files.length > MAX_IMAGES) {
        const room = MAX_IMAGES - prev.length;
        throw new UserError(
          room <= 0
            ? `Banner đã đủ ${MAX_IMAGES} ảnh — xóa bớt để thêm ảnh mới.`
            : `Chỉ còn chỗ cho ${room} ảnh (tối đa ${MAX_IMAGES}). Vui lòng chọn ít ảnh hơn.`
        );
      }
      const urls = [];
      for (const f of files) urls.push(await storeImage(f));
      let pos = parseInt(req.body.position, 10);
      if (!Number.isFinite(pos) || pos < 1 || pos > prev.length + 1) pos = prev.length + 1;
      const next = [...prev.slice(0, pos - 1), ...urls, ...prev.slice(pos - 1)];
      await saveList(next, prev);
    });
    res.json(await state(req));
  })
);

// Thay ảnh (giữ nguyên vị trí): image + url của ảnh cần thay.
router.put(
  "/replace",
  requireRole(...WRITE_ROLES),
  withFiles(upload.single("image")),
  handle(async (req, res) => {
    if (!req.file) throw new UserError("Chưa chọn ảnh thay thế.");
    await serial(async () => {
      const prev = await currentList();
      const idx = prev.indexOf(String(req.body.url || ""));
      if (idx < 0) throw new UserError("Ảnh cần thay không còn trong banner (có thể vừa được người khác sửa). Hãy tải lại trang.", 409);
      const url = await storeImage(req.file);
      const next = [...prev];
      next[idx] = url;
      await saveList(next, prev);
    });
    res.json(await state(req));
  })
);

// Sắp xếp lại: images = đúng các ảnh hiện có, theo thứ tự mới.
router.put(
  "/order",
  requireRole(...WRITE_ROLES),
  handle(async (req, res) => {
    const order = Array.isArray(req.body?.images) ? req.body.images.map(String) : [];
    await serial(async () => {
      const prev = await currentList();
      const same = order.length === prev.length && new Set(order).size === order.length && order.every((u) => prev.includes(u));
      if (!same) throw new UserError("Danh sách ảnh đã thay đổi (có thể vừa được người khác sửa). Hãy tải lại trang rồi sắp xếp lại.", 409);
      await saveList(order, prev);
    });
    res.json(await state(req));
  })
);

// Xoá 1 ảnh: body { url }. Banner luôn phải còn ít nhất 1 ảnh.
router.delete(
  "/",
  requireRole(...WRITE_ROLES),
  handle(async (req, res) => {
    const url = String(req.body?.url || "");
    await serial(async () => {
      const prev = await currentList();
      if (!prev.includes(url)) throw new UserError("Ảnh này không còn trong banner. Hãy tải lại trang.", 409);
      if (prev.length <= 1) throw new UserError("Banner cần ít nhất 1 ảnh.");
      await saveList(
        prev.filter((u) => u !== url),
        prev
      );
    });
    res.json(await state(req));
  })
);

// Về bộ ảnh mặc định (mảng rỗng → MiniApp dùng ảnh có sẵn trong app).
router.post(
  "/reset",
  requireRole(...WRITE_ROLES),
  handle(async (req, res) => {
    await serial(async () => {
      const prev = await readStored();
      await saveList([], prev);
    });
    res.json(await state(req));
  })
);

module.exports = router;
