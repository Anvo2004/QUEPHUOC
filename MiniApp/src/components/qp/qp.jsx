import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import QP_ICON_PATHS from "./qp-icon-paths.js";
import { useSite } from "../../data/site-context.jsx";
import { QpPhotoScene } from "../ns/ns-scenes.jsx";

import icAlarm from "../../static/qp-icons/ic-alarm.png";
import icCalbolt from "../../static/qp-icons/ic-calbolt.png";
import icCalmed from "../../static/qp-icons/ic-calmed.png";
import icChat from "../../static/qp-icons/ic-chat.png";
import icDatabase from "../../static/qp-icons/ic-database.png";
import icFilelist from "../../static/qp-icons/ic-filelist.png";
import icFileqr from "../../static/qp-icons/ic-fileqr.png";
import icFoldersearch from "../../static/qp-icons/ic-foldersearch.png";
import icGong from "../../static/qp-icons/ic-gong.png";
import icLandmark from "../../static/qp-icons/ic-landmark.png";
import icLearn from "../../static/qp-icons/ic-learn.png";
import icMap from "../../static/qp-icons/ic-map.png";
import icMegaphone from "../../static/qp-icons/ic-megaphone.png";
import icMountain from "../../static/qp-icons/ic-mountain.png";
import icPhone from "../../static/qp-icons/ic-phone.png";
import icSparkle from "../../static/qp-icons/ic-sparkle.png";
import icStore from "../../static/qp-icons/ic-store.png";
import icStorm from "../../static/qp-icons/ic-storm.png";
import icSurvey from "../../static/qp-icons/ic-survey.png";
import icUsers from "../../static/qp-icons/ic-users.png";
import icVillage from "../../static/qp-icons/ic-village.png";

// ============================================================
// Bộ giao diện "Quế Phước Số – Giao diện mới" (docs/QuePhuocSo-giao-dien.zip):
// nền xanh lá #8CC63F + viền núi, thân bo góc #F6F9F0, nút chính cam #D9600A,
// font Nunito, icon 3D (PNG) và icon nét (SVG). CSS: css/qp.css.
// Trang mới: <Page className="qp-page"> <QpHero …/> <QpBody>…</QpBody> </Page>.
// ============================================================

export const QP = {
  green: "#8CC63F",
  inkGreen: "#16300A",
  deep: "#3E6B10",
  deep2: "#2C4E0A",
  lightGreen: "#F1F8E4",
  lightGreenLine: "#DCEBC2",
  orange: "#D9600A",
  orangeText: "#B44A06",
  lightOrange: "#FFEFE0",
  bg: "#F6F9F0",
  ink: "#1C2A12",
  muted: "#5B6B4C",
  line: "#E6EEDA",
};

// ---------- Icon nét ----------
export const QpIcon = ({ name, size = 20, color = "currentColor", sw = 2, className, style }) => {
  const d = QP_ICON_PATHS[name];
  if (!d) return null;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ display: "block", flexShrink: 0, ...style }}
      dangerouslySetInnerHTML={{ __html: d }}
    />
  );
};

// ---------- Icon 3D dạng ảnh ----------
export const QP_PNG = {
  alarm: icAlarm,
  calbolt: icCalbolt,
  calmed: icCalmed,
  chat: icChat,
  database: icDatabase,
  filelist: icFilelist,
  fileqr: icFileqr,
  foldersearch: icFoldersearch,
  gong: icGong,
  landmark: icLandmark,
  learn: icLearn,
  map: icMap,
  megaphone: icMegaphone,
  mountain: icMountain,
  phone: icPhone,
  sparkle: icSparkle,
  store: icStore,
  storm: icStorm,
  survey: icSurvey,
  users: icUsers,
  village: icVillage,
};

// Tên icon (Material Symbols) lưu trong AppLink (AdminWeb → Icon & liên kết) → icon 3D.
// Không có trong bảng: trả null để nơi gọi rơi về icon cũ.
const APP_ICON_TO_PNG = {
  storm: "storm",
  thunderstorm: "storm",
  flood: "storm",
  campaign: "megaphone",
  volunteer_activism: "megaphone",
  notifications: "megaphone",
  map: "map",
  location_on: "map",
  storefront: "store",
  store: "store",
  theater_comedy: "gong",
  temple_buddhist: "gong",
  travel_explore: "mountain",
  landscape: "mountain",
  groups: "users",
  diversity_3: "users",
  vaccines: "calmed",
  medical_services: "calmed",
  rate_review: "chat",
  forum: "chat",
  chat: "chat",
  holiday_village: "village",
  home_work: "village",
  call: "phone",
  phone: "phone",
  qr_code_2: "fileqr",
  qr_code: "fileqr",
  computer: "learn",
  school: "learn",
  star: "survey",
  fact_check: "survey",
  schedule: "alarm",
  alarm: "alarm",
  account_balance: "landmark",
  public: "database",
  database: "database",
  auto_awesome: "sparkle",
  smart_toy: "sparkle",
  search: "foldersearch",
  folder_open: "foldersearch",
  description: "filelist",
  article: "filelist",
  bolt: "calbolt",
  electric_bolt: "calbolt",
};
export const pngForAppIcon = (name) => QP_PNG[APP_ICON_TO_PNG[name]] || null;

export const QpPng = ({ name, src, size = 56, radius, alt = "", className, style }) => {
  const url = src || QP_PNG[name];
  if (!url) return null;
  return (
    <img
      src={url}
      alt={alt}
      width={size}
      height={size}
      className={`qp-png ${className || ""}`}
      style={{ width: size, height: size, borderRadius: radius ?? Math.round(size * 0.29), ...style }}
    />
  );
};

// ---------- Ô icon 3D dạng gradient (icon nét trắng nổi) ----------
const TONES = {
  green: ["#BDE873", "#5C9C1C", "#3A6C0D", "rgba(92,156,28,0.38)"],
  orange: ["#FFBA78", "#E0610B", "#9C3E06", "rgba(224,97,11,0.36)"],
  amber: ["#FFE486", "#EF9E10", "#A36704", "rgba(239,158,16,0.40)"],
  leaf: ["#8CCB47", "#2F6311", "#1B3C06", "rgba(47,99,17,0.38)"],
};
export const QpTile = ({ icon, tone = "orange", size = 44, radius }) => {
  const t = TONES[tone] || TONES.orange;
  const r = radius ?? Math.round(size * 0.32);
  const px = (k, min) => Math.max(min, Math.round(size * k));
  return (
    <span
      className="qp-tile"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: `linear-gradient(155deg, ${t[0]} 0%, ${t[1]} 100%)`,
        boxShadow: `inset 0 ${px(0.04, 1)}px 0 rgba(255,255,255,0.65), inset 0 -${px(0.07, 2)}px ${px(0.12, 3)}px rgba(0,0,0,0.18), 0 ${px(0.12, 2)}px ${px(0.24, 4)}px ${t[3]}`,
      }}
      aria-hidden="true"
    >
      <span className="qp-tile__shine" style={{ borderRadius: `${r}px ${r}px 45% 45%` }} />
      <span className="qp-tile__dot" />
      <span
        style={{
          position: "relative",
          display: "inline-flex",
          filter: `drop-shadow(0 ${px(0.035, 1)}px 0 ${t[2]}) drop-shadow(0 ${px(0.05, 1)}px ${px(0.06, 1)}px rgba(0,0,0,0.25))`,
        }}
      >
        <QpIcon name={icon} size={Math.round(size * 0.52)} color="#FFFFFF" sw={size < 36 ? 2.7 : 2.3} />
      </span>
    </span>
  );
};

// ---------- Viền núi của phần đầu ----------
export const QpHills = () => (
  <svg className="qp-hills" viewBox="0 0 390 96" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 64 C 50 30, 95 30, 140 54 S 230 82, 280 46 S 360 22, 390 36 V96 H0 Z" fill="#80BB36" />
    <path d="M0 82 C 70 58, 130 72, 190 66 S 320 52, 390 68 V96 H0 Z" fill="#77B22E" />
  </svg>
);

export function useQpBack(fallback = "/") {
  const navigate = useNavigate();
  const location = useLocation();
  return () => (location.key === "default" ? navigate(fallback) : navigate(-1));
}

// ---------- Phần đầu trang con ----------
// png: tên icon 3D (QP_PNG) hoặc tile: { icon, tone } cho icon gradient; children: khối
// thêm trong phần đầu (vd. 3 ô thống kê, thanh điểm). Trang tab (back=false) dùng
// eyebrow "QUẾ PHƯỚC SỐ" thay nút quay lại; photo={n} = ảnh bắt đầu của trình chiếu.
// MỌI phần đầu đều là ảnh xã hiện rõ như trang chủ (không nền xanh lá, không viền đồi —
// xã yêu cầu 2026-12-21); trang không truyền photo bắt đầu từ ảnh 1.
export const QpHero = ({ title, desc, png, tile, back = true, onBack, children, right, eyebrow, photo, className = "" }) => {
  const goBack = useQpBack();
  const { names: n } = useSite();
  return (
    <header className={`qp-hero qp-hero--photo ${className}`}>
      <QpPhotoScene start={photo ?? 1} />
      {!back && eyebrow && <span className="qp-hero__eyebrow">{eyebrow}</span>}
      {back && (
        <div className="qp-hero__bar">
          <button type="button" className="qp-hero__back" aria-label="Quay lại" onClick={onBack || goBack}>
            <QpIcon name="back" size={22} color="#FFFFFF" sw={2.4} />
          </button>
          <span className="qp-hero__brand">{n.appName || "Quế Phước Số"}</span>
          {right && <span style={{ marginLeft: "auto" }}>{right}</span>}
        </div>
      )}
      <div className="qp-hero__head">
        {(png || tile || title) && (
          <div className="qp-hero__title-row">
            {png && <QpPng name={png} size={56} radius={16} className="qp-hero__icon" />}
            {tile && <QpTile icon={tile.icon} tone={tile.tone} size={56} radius={16} />}
            {title && <h1 className="qp-hero__title">{title}</h1>}
          </div>
        )}
        {desc && <p className="qp-hero__desc">{desc}</p>}
      </div>
      {children && <div className="qp-hero__extra">{children}</div>}
    </header>
  );
};

export const QpBody = ({ children, className = "", style }) => (
  <main className={`qp-body ${className}`} style={style}>
    {children}
  </main>
);

// 3 ô số liệu trong phần đầu (Thôn xóm, Dân số…)
export const QpHeroStats = ({ items }) => (
  <div className="qp-hero-stats" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
    {items.map((it) => (
      <div className="qp-hero-stat" key={it.label}>
        <b>{it.value ?? "—"}</b>
        <span>{it.label}</span>
      </div>
    ))}
  </div>
);

// ---------- Tab dạng khung trắng, ô chọn xanh ----------
export const QpSegment = ({ options, value, onChange, ariaLabel }) => (
  <div
    className="qp-seg"
    role="tablist"
    aria-label={ariaLabel}
    style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
  >
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="tab"
        aria-selected={o.value === value}
        className={`qp-seg__btn${o.value === value ? " is-on" : ""}`}
        onClick={() => onChange(o.value)}
      >
        {o.icon && <QpIcon name={o.icon} size={18} color={QP.inkGreen} />}
        {o.label}
      </button>
    ))}
  </div>
);

// ---------- Chip lọc dạng viên ----------
export const QpChips = ({ options, value, onChange, ariaLabel }) => (
  <div className="qp-chips" role="tablist" aria-label={ariaLabel}>
    {options.map((o) => (
      <button
        key={o.value}
        type="button"
        role="tab"
        aria-selected={o.value === value}
        className={`qp-chip${o.value === value ? " is-on" : ""}`}
        onClick={() => onChange(o.value)}
      >
        {o.label}
      </button>
    ))}
  </div>
);

// ---------- Ô tìm kiếm có icon ----------
export const QpSearch = ({ value, onChange, placeholder, ariaLabel }) => (
  <div className="qp-field">
    <span className="qp-field__icon" aria-hidden="true">
      <QpIcon name="search" size={18} color={QP.deep} />
    </span>
    <input
      type="search"
      className="qp-input"
      aria-label={ariaLabel || placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

// ---------- Ô nhập có icon (input/select) ----------
export const QpFieldIcon = ({ icon, children, area = false }) => (
  <div className={`qp-field${area ? " qp-field--area" : ""}`}>
    <span className="qp-field__icon" aria-hidden="true">
      <QpIcon name={icon} size={18} color={QP.deep} />
    </span>
    {children}
  </div>
);

// ---------- Khối rỗng / đang tải / lỗi ----------
export const QpEmpty = ({ png, tile, title, desc, children }) => (
  <div className="qp-card qp-empty">
    {png && <QpPng name={png} size={60} radius={30} />}
    {tile && <QpTile icon={tile.icon} tone={tile.tone || "green"} size={60} radius={30} />}
    {title && <span className="qp-empty__title">{title}</span>}
    {desc && <span className="qp-empty__desc">{desc}</span>}
    {children}
  </div>
);

export const QpLoading = ({ text = "Đang tải…" }) => <div className="qp-card qp-loading">{text}</div>;

// ---------- Hàng danh sách: ô icon + chữ + mũi tên ----------
export const QpRow = ({ tile, png, title, sub, right, onClick, chevron = true, as = "button" }) => {
  const Tag = onClick ? "button" : as === "button" ? "div" : as;
  return (
    <Tag type={Tag === "button" ? "button" : undefined} className="qp-row" onClick={onClick}>
      {tile && <QpTile icon={tile.icon} tone={tile.tone} size={44} />}
      {png && <QpPng name={png} size={44} radius={14} />}
      <span className="qp-row__text">
        <span className="qp-row__title">{title}</span>
        {sub && <span className="qp-row__sub">{sub}</span>}
      </span>
      {right}
      {chevron && onClick && <QpIcon name="chevron" size={18} color={QP.muted} />}
    </Tag>
  );
};

// ---------- Nút ----------
export const QpButton = ({ children, icon, variant = "primary", className = "", ...rest }) => (
  <button type="button" className={`qp-btn qp-btn--${variant} ${className}`} {...rest}>
    {children}
    {icon && <QpIcon name={icon} size={20} color={variant === "primary" ? "#FFFFFF" : QP.deep2} sw={2.4} />}
  </button>
);

// Tiêu đề mục có ô icon gradient (Tiện ích nhanh, Tin tức…)
export const QpSectionTitle = ({ icon, tone = "orange", children, action }) => (
  <div className="qp-sec">
    <div className="qp-sec__left">
      <QpTile icon={icon} tone={tone} size={36} radius={12} />
      <h2 className="qp-sec__title">{children}</h2>
    </div>
    {action}
  </div>
);
