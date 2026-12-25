import React from "react";
import { useSite } from "../data/site-context.jsx";
import defaultLogo from "../static/logo-quephuoc.png";

// Logo của xã — ảnh, kích thước, kiểu khung đều đổi ở AdminWeb → Nội dung MiniApp →
// khung "Logo MiniApp" (Backend/src/routes/siteLogo.js, lưu SiteInfo.branding). Không có
// giá trị thì dùng logo đóng gói sẵn, 60×60, khung tròn.
//
// - variant "home": đầu Trang chủ, đúng chiều rộng × chiều cao cán bộ chỉnh (ảnh lấp đầy
//   khung — khoá tỉ lệ ở AdminWeb thì không méo).
// - variant "card": thẻ Liên hệ / Công dân — cùng tỉ lệ, cao 56px (logo quá dài thì rộng tối đa 112px).
const LIMITS = { min: 32, max: 120 };
const DEFAULTS = { width: 60, height: 60 };
const CARD_HEIGHT = 56;
const CARD_MAX_WIDTH = 112;

const sizeOr = (v, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= LIMITS.min && n <= LIMITS.max ? n : fallback;
};

const SHADOW = {
  home: {
    round: "0 0 0 3px rgba(255,255,255,.4), 0 10px 22px -6px rgba(5,25,60,.55)",
    free: "drop-shadow(0 6px 12px rgba(5,25,60,.45))",
  },
  card: {
    round: "0 8px 18px -6px rgba(40,70,10,.45)",
    free: "drop-shadow(0 4px 8px rgba(40,70,10,.3))",
  },
};

export default function SiteLogo({ variant = "home" }) {
  const { names: n } = useSite();
  const w = sizeOr(n.logoWidth, DEFAULTS.width);
  const h = sizeOr(n.logoHeight, DEFAULTS.height);
  const round = n.logoShape !== "free";

  let width = w;
  let height = h;
  if (variant === "card") {
    height = CARD_HEIGHT;
    width = Math.round((CARD_HEIGHT * w) / h);
    if (width > CARD_MAX_WIDTH) {
      width = CARD_MAX_WIDTH;
      height = Math.round((CARD_MAX_WIDTH * h) / w);
    }
  }

  const shadow = SHADOW[variant === "card" ? "card" : "home"];
  return (
    <img
      src={n.logoUrl || defaultLogo}
      alt={`Logo ${n.phrase}`}
      width={width}
      height={height}
      style={{
        flex: `0 0 ${width}px`,
        width,
        height,
        objectFit: "fill",
        borderRadius: round ? "50%" : 0,
        boxShadow: round ? shadow.round : "none",
        filter: round ? "none" : shadow.free,
      }}
    />
  );
}
