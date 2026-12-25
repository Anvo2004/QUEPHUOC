import React from "react";
import { useSlideshow } from "../ns/ns-scenes.jsx";
import Icon3D from "./icon3d.jsx";

// ============================================================
// Khối dùng chung của giao diện "Sơn thủy Quế Phước" (5 tab chính). CSS: css/sonthuy.css.
// Phần đầu (StHero) giữ ảnh banner cũ chạy luân phiên (SiteInfo.branding.heroImages, đổi ở
// AdminWeb → Nội dung MiniApp), thêm chấm chỉ vị trí ảnh và mép sóng màu nền trang.
// ============================================================

export const ST_BG = "#F3F7F0";

/**
 * start: ảnh bắt đầu (mỗi tab một ảnh khác cho đỡ lặp). dots: khoảng cách chấm tới đáy (px) —
 * để cao hơn khi có thẻ trắng đè lên mép dưới phần đầu.
 */
export const StHero = ({ start = 0, minHeight = 230, dots = 30, className = "", children }) => {
  const [photos, active] = useSlideshow(start);
  return (
    <header className={`st-hero ${className}`} style={{ minHeight }}>
      <div className="st-hero__photo" aria-hidden="true">
        {photos.map((src, i) => (
          <div key={src} className={`st-hero__img${i === active ? " is-on" : ""}`} style={{ backgroundImage: `url(${src})` }} />
        ))}
        <div className="st-hero__shade" />
      </div>
      {photos.length > 1 && (
        <div className="st-hero__dots" style={{ bottom: dots }} aria-hidden="true">
          {photos.map((src, i) => (
            <i key={src} className={i === active ? "is-on" : ""} />
          ))}
        </div>
      )}
      <svg className="st-hero__wave" viewBox="0 0 375 24" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12C90 -2 190 26 375 6V24H0Z" fill={ST_BG} />
      </svg>
      <div className="st-hero__in" style={{ paddingBottom: dots + 22 }}>
        {children}
      </div>
    </header>
  );
};

// Dòng chữ nhỏ in hoa + tiêu đề + mô tả trong phần đầu các tab.
export const StHeroText = ({ eyebrow, title, desc }) => (
  <div className="st-hero__text">
    {eyebrow && <span className="st-eyebrow">{eyebrow}</span>}
    {title && <h1 className="st-h1">{title}</h1>}
    {desc && <p className="st-hero__desc">{desc}</p>}
  </div>
);

// Tiêu đề mục: icon 3D 34px + chữ 17/800 + nút phụ bên phải (vd. "Xem thêm").
export const StSection = ({ icon, children, action }) => (
  <div className="st-sec">
    {icon && <Icon3D name={icon} size={34} />}
    <h2 className="st-sec__t">{children}</h2>
    {action}
  </div>
);

export const StChevron = ({ color = "#6B7B66", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m9 6 6 6-6 6" />
  </svg>
);

export const StArrow = ({ color = "#fff", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// Dòng danh sách trong thẻ trắng: icon 3D 48 + tiêu đề 15/700 + dòng phụ 13 + mũi tên.
export const StRow = ({ icon, iconNode, title, sub, onClick, right, disabled }) => (
  <button type="button" className="st-row" onClick={onClick} disabled={disabled}>
    {iconNode || (icon && <Icon3D name={icon} size={48} />)}
    <span className="st-row__text">
      <span className="st-row__t">{title}</span>
      {sub && <span className="st-row__s">{sub}</span>}
    </span>
    {right === undefined ? <StChevron /> : right}
  </button>
);
