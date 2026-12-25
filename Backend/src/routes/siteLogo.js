const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const config = require("../config");
const SiteInfo = require("../models/SiteInfo");
const { requireRole } = require("../middleware/auth");

// ============================================================
// Logo của xã trên MiniApp — AdminWeb → Nội dung MiniApp → khung "Logo MiniApp"
// (components/site/LogoManager.jsx). Cùng cách làm với ảnh banner (routes/heroImages.js).
//
// Lưu trong SiteInfo.branding:
//   logoUrl     — link ảnh logo; rỗng = logo đóng gói sẵn trong MiniApp (bản sao ở
//                 public/brand/logo-quephuoc.png để AdminWeb xem trước / làm ảnh chia sẻ).
//   logoWidth   — chiều rộng logo ở đầu Trang chủ (px), LIMITS.min–LIMITS.max.
//   logoHeight  — chiều cao (px). Thẻ Liên hệ / Công dân dùng cùng tỉ lệ, cao 56px.
//   logoShape   — "round" (khung tròn, như mặc định) | "free" (giữ nguyên hình, không cắt).
// Thiếu giá trị nào thì MiniApp dùng DEFAULTS.
//
// - Ảnh tải lên: kiểm tra định dạng thật (byte đầu file), thu nhỏ cạnh dài ≤ 512px, lưu PNG
//   (GIỮ nền trong suốt — khác banner là JPEG). Lưu ở public/images/logo/ (ngoài git),
//   phục vụ qua /images. Logo cũ đã tải lên bị xoá khi thay logo mới hoặc về mặc định.
// - Chỉ đổi qua các route này — PUT /api/site-info giữ nguyên các giá trị logo đang có
//   (routes/siteContent.js), để nút "Lưu thay đổi" không ghi đè logo vừa đổi.
// ============================================================

const LIMITS = { min: 32, max: 120 };
const DEFAULTS = { width: 60, height: 60, shape: "round" };
const SHAPES = ["round", "free"];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 512;
const WRITE_ROLES = ["superadmin", "dept_leader", "officer"];

const PUBLIC_DIR = path.join(__dirname, "..", "..", "public");
const UPLOAD_DIR = path.join(PUBLIC_DIR, "images", "logo");
const DEFAULT_FILE = "logo-quephuoc.png"; // public/brand/ — trùng logo đóng gói trong MiniApp

const base = () => (config.publicUrl || "").replace(/\/+$/, "");
const uploadUrlPrefix = () => `${base()}/images/logo/`;
const defaultUrl = () => `${base()}/brand/${DEFAULT_FILE}`;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } });

class UserError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

let queue = Promise.resolve();
const serial = (fn) => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
};

const str = (v) => (typeof v === "string" ? v.trim() : "");
const sizeOr = (v, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= LIMITS.min && n <= LIMITS.max ? n : fallback;
};

async function readBranding() {
  const doc = await SiteInfo.findOne().select("branding").lean();
  return doc?.branding || {};
}

async function state(req) {
  const b = await readBranding();
  const stored = str(b.logoUrl);
  return {
    logoUrl: stored || defaultUrl(),
    isDefault: !stored,
    defaultUrl: defaultUrl(),
    width: sizeOr(b.logoWidth, DEFAULTS.width),
    height: sizeOr(b.logoHeight, DEFAULTS.height),
    shape: SHAPES.includes(b.logoShape) ? b.logoShape : DEFAULTS.shape,
    defaults: DEFAULTS,
    limits: LIMITS,
    canEdit: WRITE_ROLES.includes(req.user?.role),
  };
}

// Kích thước + kiểu khung gửi lên — sai thì báo lỗi rõ ràng, không tự sửa âm thầm.
function parseSize(body = {}) {
  const width = Math.round(Number(body.width));
  const height = Math.round(Number(body.height));
  const inRange = (n) => Number.isFinite(n) && n >= LIMITS.min && n <= LIMITS.max;
  if (!inRange(width) || !inRange(height)) {
    throw new UserError(`Chiều rộng và chiều cao logo phải từ ${LIMITS.min} đến ${LIMITS.max} px.`);
  }
  const shape = String(body.shape || DEFAULTS.shape);
  if (!SHAPES.includes(shape)) throw new UserError("Kiểu khung logo không hợp lệ.");
  return { width, height, shape };
}

async function saveBranding(set, prevUrl) {
  const $set = { updatedAt: new Date() };
  for (const [k, v] of Object.entries(set)) $set[`branding.${k}`] = v;
  await SiteInfo.findOneAndUpdate({}, { $set }, { upsert: true, setDefaultsOnInsert: true });
  // Xoá file logo đã tải lên không còn dùng (logo mặc định trong brand/ không bao giờ xoá).
  if (prevUrl && "logoUrl" in set && set.logoUrl !== prevUrl && prevUrl.startsWith(uploadUrlPrefix())) {
    const file = path.basename(prevUrl);
    if (/^logo-[\w-]+\.png$/.test(file)) await fs.unlink(path.join(UPLOAD_DIR, file)).catch(() => {});
  }
}

function detectType(buf) {
  if (!buf || buf.length < 12) return "";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  return "";
}

async function storeLogo(file) {
  if (!detectType(file.buffer)) {
    throw new UserError(`Tệp "${file.originalname || "ảnh"}" không phải ảnh PNG, JPG hoặc WEBP. Vui lòng chọn tệp ảnh khác.`);
  }
  const { createCanvas, loadImage } = require("@napi-rs/canvas");
  let img;
  try {
    img = await loadImage(file.buffer);
  } catch {
    throw new UserError(`Không đọc được ảnh "${file.originalname || ""}". Tệp có thể bị hỏng — vui lòng chọn ảnh khác.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h); // không tô nền — giữ phần trong suốt của logo
  const out = await canvas.encode("png");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `logo-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.png`;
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
          ? "Ảnh lớn hơn 5MB. Vui lòng chọn ảnh nhỏ hơn rồi thử lại."
          : "Tệp tải lên không hợp lệ. Chỉ chọn 1 ảnh logo.";
      return res.status(400).json({ error: msg });
    }
    console.error("[siteLogo]", err);
    res.status(500).json({ error: "Có lỗi khi lưu logo. Vui lòng thử lại." });
  }
};

const withFile = (mw) => (req, res, next) =>
  mw(req, res, (err) => (err ? handle(() => Promise.reject(err))(req, res) : next()));

router.get("/", handle(async (req, res) => res.json(await state(req))));

// Thay logo: image (1 tệp) + width, height, shape (kích thước đang chỉnh ở khung xem trước).
router.post(
  "/",
  requireRole(...WRITE_ROLES),
  withFile(upload.single("image")),
  handle(async (req, res) => {
    if (!req.file) throw new UserError("Chưa chọn ảnh logo.");
    const size = parseSize(req.body);
    await serial(async () => {
      const prev = str((await readBranding()).logoUrl);
      const url = await storeLogo(req.file);
      await saveBranding(
        { logoUrl: url, logoWidth: size.width, logoHeight: size.height, logoShape: size.shape },
        prev
      );
    });
    res.json(await state(req));
  })
);

// Chỉ đổi kích thước / kiểu khung, giữ nguyên ảnh logo đang dùng.
router.put(
  "/size",
  requireRole(...WRITE_ROLES),
  handle(async (req, res) => {
    const size = parseSize(req.body);
    await serial(() => saveBranding({ logoWidth: size.width, logoHeight: size.height, logoShape: size.shape }));
    res.json(await state(req));
  })
);

// Về logo mặc định (logo đóng gói trong MiniApp) và kích thước mặc định.
router.post(
  "/reset",
  requireRole(...WRITE_ROLES),
  handle(async (req, res) => {
    await serial(async () => {
      const prev = str((await readBranding()).logoUrl);
      await saveBranding(
        { logoUrl: "", logoWidth: DEFAULTS.width, logoHeight: DEFAULTS.height, logoShape: DEFAULTS.shape },
        prev
      );
    });
    res.json(await state(req));
  })
);

module.exports = router;
