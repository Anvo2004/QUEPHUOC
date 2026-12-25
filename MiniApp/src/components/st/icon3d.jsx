import React, { useId } from "react";
import Icon from "../icon.jsx";

// ============================================================
// Bộ icon 3D của giao diện "Sơn thủy Quế Phước" (file thiết kế MiniApp, trang
// "Giao diện Sơn thủy" + "Theme & Icon 3D"). Mỗi icon là SVG lưới 48×48 gồm các lớp:
//   W  thân trắng   · a  khối màu chính (tone A) · b  khối màu phụ (tone B)
//   w2 chi tiết trắng · s  điểm nắng vàng · k  nét đậm · h  vệt sáng
// vẽ thêm 1 lớp "đáy" lệch xuống 1.7px cho cảm giác nổi khối + bóng elip dưới chân.
// Ô nền "gối" (goi) trắng ngà bo góc 28% kích thước; round = ô tròn (nút Phản ánh giữa).
// ============================================================

const T = (hi, base, lo) => ({ hi, base, lo });
const THEME = {
  goiBg: "linear-gradient(160deg,#FFFFFF 0%,#EEF5E8 100%)",
  goiSh: "inset 0 1px 0 #fff, 0 0 0 1px rgba(31,90,60,.07), 0 8px 16px -8px rgba(31,90,60,.38)",
  backW: "#C6D2C2",
  spark: T("#FFF4B0", "#FFD23F", "#C98A00"),
  white: T("#FFFFFF", "#ECF0E8", "#C3CCBC"),
  tones: {
    green: T("#B7E77E", "#6DB12E", "#3D7514"),
    orange: T("#FFC48E", "#F27A1F", "#B3500A"),
    blue: T("#9EE0F5", "#2391C4", "#145A82"),
    red: T("#FFAEA8", "#E8504A", "#A52A26"),
    violet: T("#D0BFFF", "#8062F2", "#4C33B3"),
    amber: T("#FFE590", "#F4AE18", "#B57606"),
    teal: T("#93EEE0", "#17A89A", "#0B6A60"),
  },
};

const rgba = (hex, a) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${a})`;
};

// ---- Hình cơ bản trên lưới 48 (mọi đường con đi cùng chiều kim đồng hồ để chồng lên nhau gộp lại) ----
const n = (v) => +v.toFixed(2);
const R = (x, y, w, h, r) =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 -${r} ${r}h-${n(w - 2 * r)}a${r} ${r} 0 0 1 -${r} -${r}v-${n(h - 2 * r)}a${r} ${r} 0 0 1 ${r} -${r}Z`;
const E = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${rx} ${ry} 0 1 1 ${n(2 * rx)} 0a${rx} ${ry} 0 1 1 -${n(2 * rx)} 0Z`;
const Ei = (cx, cy, rx, ry) => `M${n(cx - rx)} ${n(cy)}a${rx} ${ry} 0 1 0 ${n(2 * rx)} 0a${rx} ${ry} 0 1 0 -${n(2 * rx)} 0Z`;
const C = (cx, cy, r) => E(cx, cy, r, r);
const RING = (cx, cy, r, ir) => C(cx, cy, r) + Ei(cx, cy, ir, ir);
const P = (pts) => {
  let a = pts.trim().split(/\s+/).map((p) => p.split(",").map(Number));
  let s = 0;
  a.forEach((p, i) => {
    const q = a[(i + 1) % a.length];
    s += p[0] * q[1] - q[0] * p[1];
  });
  if (s < 0) a = a.reverse();
  return "M" + a.map((p) => p.join(" ")).join("L") + "Z";
};
const STAR = (cx, cy, ro, ri, k = 5) =>
  P(
    Array.from({ length: k * 2 }, (_, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI) / k;
      const rr = i % 2 ? ri : ro;
      return `${n(cx + rr * Math.cos(ang))},${n(cy + rr * Math.sin(ang))}`;
    }).join(" ")
  );

const CAL_W = R(6, 10, 36, 32, 6);
const CAL_A = R(6, 10, 36, 12, 6) + R(6, 16, 36, 6, 0);
const CAL_K = R(14, 5, 4, 10, 2) + R(30, 5, 4, 10, 2);
const DOC_W = "M11 4H28L38 14V41A3 3 0 0 1 35 44H14A3 3 0 0 1 11 41Z";

// A/B = tone khối chính/phụ; các khoá còn lại là lớp hình như mô tả ở đầu file.
const ICONS = {
  home: { A: "green", B: "orange", W: R(10, 21, 28, 21, 3), a: P("4,24 24,6 44,24 40,27 24,13 8,27"), b: R(20, 29, 8, 13, 2), w2: R(13, 25, 5, 5, 1.2) + R(30, 25, 5, 5, 1.2), h: P("9,22 24,9 26,10.5 11,23.5") },
  services: { A: "blue", B: "amber", a: R(5, 5, 17, 17, 5) + R(26, 26, 17, 17, 5), b: R(26, 5, 17, 17, 5), W: R(5, 26, 17, 17, 5), h: R(8, 7, 9, 3, 1.5) + R(29, 7, 9, 3, 1.5) + R(29, 28, 9, 3, 1.5) },
  report: { A: "orange", B: "blue", a: R(3, 5, 35, 27, 9) + P("9,30 8,41 19,31"), w2: R(18, 10, 5, 13, 2.5) + C(20.5, 27.5, 2.7), b: P("29,39 41,27 45.5,31.5 33.5,43.5"), k: P("29,39 33.5,43.5 27,45.5"), s: P("41,27 43.5,24.5 48,29 45.5,31.5"), h: R(8, 8, 13, 3, 1.5) },
  contact: { A: "teal", B: "green", a: "M11 6H17L21 15L16.5 18.5A23 23 0 0 0 29.5 31.5L33 27L42 31V37A5 5 0 0 1 37 42C20 42 6 28 6 11A5 5 0 0 1 11 6Z", s: "M30 5A13 13 0 0 1 43 18H39.5A9.5 9.5 0 0 0 30 8.5Z", h: P("10,9 15,9 15,11 10,12") },
  citizen: { A: "violet", B: "blue", a: "M7 43A17 15 0 0 1 41 43Z", W: C(24, 16, 9.5), h: E(21, 12, 4, 2.2) },
  disaster: { A: "blue", B: "blue", W: C(16, 22, 8) + C(27, 17, 10.5) + C(36, 24, 7) + R(9, 21, 33, 10, 5), b: P("12,35 15,34 13,41 10,41") + P("34,35 37,34 35,41 32,41"), s: P("27,24 18,36 24,36 21,46 32,32 26,32 29,24"), h: E(24, 11, 5, 2) },
  // Phản ánh của tôi: tờ phản ánh cam (tờ sau trắng) + huy hiệu xanh có dấu tích.
  myreport: { A: "orange", B: "green", W: R(14, 4, 26, 33, 5), a: R(7, 9, 26, 34, 5), b: C(35, 36, 9), w2: R(12, 17, 16, 3.2, 1.6) + R(12, 24, 16, 3.2, 1.6) + R(12, 31, 9, 3.2, 1.6) + P("30,36.5 32.3,34.2 34.6,36.5 39.4,31.7 41.7,34 34.6,41.1"), h: R(10, 11.5, 9, 2.4, 1.2) },
  map: { A: "red", B: "teal", b: P("4,14 16,10 30,14 44,10 44,38 30,42 16,38 4,42"), w2: P("16,10 30,14 30,42 16,38"), a: "M24 3A10.5 10.5 0 0 1 34.5 13.5C34.5 22 24 32 24 32S13.5 22 13.5 13.5A10.5 10.5 0 0 1 24 3Z", k: C(24, 13.5, 3.8), h: E(20, 8, 3, 1.6) },
  business: { A: "red", B: "blue", W: R(8, 18, 32, 24, 3), a: "M6 12L10 5H38L42 12V15A4.5 4.5 0 0 1 33 15A4.5 4.5 0 0 1 24 15A4.5 4.5 0 0 1 15 15A4.5 4.5 0 0 1 6 15Z", b: R(20, 28, 8, 14, 2), w2: R(14, 6, 4, 9, 1) + R(30, 6, 4, 9, 1), h: R(11, 7, 3, 3, 1.5) },
  culture: { A: "amber", B: "orange", b: R(6, 7, 5, 37, 2) + R(37, 7, 5, 37, 2) + R(3, 4, 42, 6, 3), a: C(24, 27, 11.5), k: RING(24, 27, 5.5, 3.5) + R(23, 10, 2, 6, 1), h: E(19, 21, 4, 2.2) },
  travel: { A: "green", B: "teal", b: P("22,42 32,23 46,42"), a: P("2,42 17,15 30,42"), w2: P("17,15 12.5,23 15.5,21.5 18,24 21.5,22"), s: C(37, 11, 6.5), h: E(35, 8.5, 2.5, 1.4) },
  population: { A: "blue", B: "violet", b: C(33, 15, 6.5) + "M21 39A12 11 0 0 1 45 39Z", a: C(17, 17, 7.5) + "M3 43A14 13 0 0 1 31 43Z", h: E(14, 13, 3, 1.6) },
  health: { A: "red", B: "red", W: CAL_W, a: CAL_A, k: CAL_K, b: "M21 25H27V29H31V35H27V39H21V35H17V29H21Z", h: R(10, 12, 10, 3, 1.5) },
  feedback: { A: "violet", B: "blue", b: R(17, 17, 27, 19, 6) + P("36,35 40,42 30,35"), a: R(4, 6, 29, 21, 6) + P("10,26 9,35 18,26"), w2: C(12, 16.5, 2.3) + C(18.5, 16.5, 2.3) + C(25, 16.5, 2.3), h: R(8, 8, 12, 3, 1.5) },
  village: { A: "orange", B: "green", W: R(6, 22, 23, 20, 2), a: P("3,24 17.5,10 32,24 29,26 17.5,15 6,26"), b: C(37, 18, 7.5) + C(33, 24, 5.5) + C(41, 24, 5.5), k: R(35.5, 27, 3, 15, 1.5), w2: R(14, 31, 7, 11, 1.5), h: E(35, 14, 2.5, 1.4) },
  qr: { A: "violet", B: "violet", W: R(4, 4, 40, 40, 9), a: R(9, 9, 12, 12, 3) + R(27, 9, 12, 12, 3) + R(9, 27, 12, 12, 3), w2: R(12.5, 12.5, 5, 5, 1.2) + R(30.5, 12.5, 5, 5, 1.2) + R(12.5, 30.5, 5, 5, 1.2), b: R(27, 27, 5, 5, 1.2) + R(34, 34, 5, 5, 1.2) + R(34, 27, 5, 5, 1.2) + R(27, 34, 5, 5, 1.2) },
  digitalclass: { A: "blue", B: "violet", a: R(8, 7, 32, 24, 4), W: R(2, 33, 44, 7, 3.5), w2: R(11, 10, 26, 18, 2), s: STAR(24, 19, 7, 2.6, 4), h: R(4, 34, 14, 2, 1) },
  survey: { A: "orange", B: "green", a: R(7, 6, 34, 39, 6), w2: R(11, 12, 26, 29, 3), b: R(16, 3, 16, 8, 3), k: P("14,27 17.5,23.5 21,27 30.5,17.5 34,21 21,34"), h: R(9, 8, 3, 10, 1.5) },
  schedule: { A: "amber", B: "orange", b: C(10, 10, 5.5) + C(38, 10, 5.5), a: C(24, 26, 16), w2: C(24, 26, 12), k: R(22.8, 16, 2.4, 11.5, 1.2) + P("23.5,25 31,30 29.8,32 22.5,27") + P("13,39 16,38 12,45 9,44") + P("35,39 32,38 36,45 39,44"), h: E(17, 15, 4, 2) },
  publicsvc: { A: "blue", B: "red", W: R(8, 20, 32, 18, 1), a: P("3,21 24,7 45,21") + R(4, 37, 40, 6, 2.5), k: R(13, 22, 3.5, 15, 1.5) + R(22.25, 22, 3.5, 15, 1.5) + R(31.5, 22, 3.5, 15, 1.5) + R(23.4, 1, 1.3, 7, 0.6), b: P("24.7,1 32,3 24.7,5.5"), h: P("9,20 24,10 24,12.5 12,20") },
  data: { A: "teal", B: "teal", a: "M8 11V37A16 5.5 0 0 0 40 37V11Z", w2: E(24, 11, 16, 5.5), k: "M8 20A16 5.5 0 0 0 40 20V22.5A16 5.5 0 0 1 8 22.5Z M8 29A16 5.5 0 0 0 40 29V31.5A16 5.5 0 0 1 8 31.5Z", s: C(34, 26, 1.6) + C(34, 35, 1.6), h: R(11, 14, 3, 20, 1.5) },
  ai: { A: "violet", B: "blue", a: STAR(21, 22, 18, 5, 4), b: STAR(38, 37, 7.5, 2.4, 4), s: STAR(38, 9, 5, 1.8, 4), h: E(19, 14, 1.6, 4) },
  lookup: { A: "amber", B: "blue", a: "M3 12A4 4 0 0 1 7 8H17L21 12H37A4 4 0 0 1 41 16V36A4 4 0 0 1 37 40H7A4 4 0 0 1 3 36Z", b: RING(28, 27, 9.5, 6.5) + P("33.5,33.5 36.5,30.5 45.5,39.5 42.5,42.5"), h: C(28, 27, 6.5) },
  procedures: { A: "green", B: "green", W: DOC_W, b: P("28,4 38,14 28,14"), a: R(17, 21, 15, 3, 1.5) + R(17, 28, 15, 3, 1.5) + R(17, 35, 10, 3, 1.5), k: C(14.5, 22.5, 1.6) + C(14.5, 29.5, 1.6) + C(14.5, 36.5, 1.6) },
  power: { A: "amber", B: "amber", W: CAL_W, a: CAL_A, k: CAL_K, s: P("27,24 18,34 24,34 21,43 31,31 25,31 28,24"), h: R(10, 12, 10, 3, 1.5) },
  subsidy: { A: "red", B: "amber", a: "M24 25C14.5 19 9 15 9 10A6.5 6.5 0 0 1 24 7.5A6.5 6.5 0 0 1 39 10C39 15 33.5 19 24 25Z", b: "M3 30H13L23 33H30A3 3 0 0 1 30 39H21L31 38.5L40 34A3 3 0 0 1 43 39L31 46H14L3 44Z", h: E(14, 10, 2.5, 1.5) },
  policy: { A: "teal", B: "red", W: DOC_W, w2: P("28,4 38,14 28,14"), a: R(16, 20, 17, 3, 1.5) + R(16, 27, 12, 3, 1.5), b: C(32, 36, 7), s: STAR(32, 36, 4, 1.7) },
  road: { A: "orange", B: "orange", a: P("19,5 29,5 38,40 10,40"), w2: P("16.5,15 31.5,15 33,21 15,21") + P("13.8,26 34.2,26 35.7,32 12.3,32"), k: R(5, 39, 38, 6, 3), h: P("20,6 22,6 16,30 14,30") },
  env: { A: "green", B: "teal", a: "M7 41C7 20 19 7 43 5C41 29 28 41 7 41Z", k: P("8,40 31,17 33,19 10,42"), b: "M5 44C3 37 5 31 12 28C13 34 11 40 5 44Z", h: E(29, 13, 4, 1.8) },
  medical: { A: "red", B: "red", W: R(5, 5, 38, 38, 11), a: "M19 11H29V19H37V29H29V37H19V29H11V19H19Z", h: R(9, 8, 10, 3, 1.5) },
  edu: { A: "blue", B: "violet", b: "M11 22V31C18 37 30 37 37 31V22L24 28Z", a: P("24,7 46,17.5 24,28 2,17.5"), s: R(40.5, 17.5, 2, 12, 1) + C(41.5, 31, 2.8), h: P("10,17 24,10.5 27,11.8 13,18.3") },
  security: { A: "violet", B: "blue", a: "M24 3L41 9.5V22C41 33 33.5 40.5 24 45C14.5 40.5 7 33 7 22V9.5Z", w2: "M24 8L36.5 13V22.5C36.5 30.5 31 36.5 24 40C17 36.5 11.5 30.5 11.5 22.5V13Z", s: STAR(24, 23, 9, 3.8), h: P("10,11 22,6.5 22,9 10,13.5") },
  other: { A: "teal", B: "teal", a: C(24, 24, 19), w2: C(15, 24, 3) + C(24, 24, 3) + C(33, 24, 3), h: E(17, 12, 5, 2.4) },
  quick: { A: "amber", B: "orange", a: P("28,2 8,27 22,27 19,46 40,19 26,19"), h: P("26,6 13,23 15,23 26,9") },
  news: { A: "green", B: "green", W: R(5, 7, 31, 36, 4), a: R(32, 15, 11, 28, 4), b: R(10, 12, 21, 9, 2), k: R(10, 25, 21, 3, 1.5) + R(10, 31, 21, 3, 1.5) + R(10, 37, 14, 3, 1.5) },
  alert: { A: "red", B: "red", a: "M21.4 6.5A3 3 0 0 1 26.6 6.5L45 39.5A3 3 0 0 1 42.4 44H5.6A3 3 0 0 1 3 39.5Z", w2: R(21.5, 16, 5, 15, 2.5) + C(24, 37, 2.8), h: P("20,11 22,9 12,27 10,28") },
  support: { A: "green", B: "blue", a: "M7 28V24A17 17 0 0 1 41 24V28H37V24A13 13 0 0 0 11 24V28Z", b: R(3, 24, 10, 15, 4.5) + R(35, 24, 10, 15, 4.5), k: "M40 38V40A5 5 0 0 1 35 45H28V42.5H35A2.5 2.5 0 0 0 37.5 40V38Z", s: R(23, 41, 7, 5, 2.5), h: R(5, 26, 2.5, 8, 1.2) },
  bell: { A: "orange", B: "amber", a: "M12 33V22A12 12 0 0 1 36 22V33L40.5 38.5H7.5Z", b: C(24, 8.5, 3.5), s: "M19 41A5 5 0 0 0 29 41Z", h: R(15, 19, 3, 12, 1.5) },
  zalo: { A: "blue", B: "blue", a: R(4, 7, 40, 28, 11) + P("11,32 10,43 21,34"), w2: C(15, 21, 2.8) + C(24, 21, 2.8) + C(33, 21, 2.8), h: R(10, 10, 14, 3, 1.5) },
  transform: { A: "amber", B: "blue", k: P("8,10 10,8 40,38 38,40") + P("38,8 40,10 10,40 8,38"), a: C(9, 9, 5.5) + C(39, 9, 5.5) + C(9, 39, 5.5) + C(39, 39, 5.5), b: C(24, 24, 7.5), h: E(22, 20.5, 3, 1.5) },
  guide: { A: "amber", B: "amber", a: C(24, 24, 19), w2: R(21.5, 20, 5, 16, 2.5) + C(24, 13.5, 3.2), h: E(16, 12, 5, 2.4) },
  vneid: { A: "red", B: "red", a: R(3, 9, 42, 30, 6), w2: C(15, 21, 4.5) + "M8 33A7 6.5 0 0 1 22 33Z" + R(26, 22, 13, 3, 1.5) + R(26, 29, 9, 3, 1.5), s: STAR(37, 15.5, 3.6, 1.5), h: R(7, 11, 12, 2.5, 1.2) },
  web: { A: "teal", B: "teal", a: C(24, 24, 19), k: E(24, 24, 8.5, 19) + Ei(24, 24, 6, 16.5) + R(5, 22.6, 38, 2.8, 1.4) + R(22.6, 5, 2.8, 38, 1.4), h: E(16, 12, 5, 2.4) },
  mail: { A: "blue", B: "red", W: R(4, 10, 40, 29, 6), k: P("6,13 24,27 42,13 42,16.5 24,30.5 6,16.5"), b: C(38, 35, 7), w2: P("34.5,35 36,33.5 37.6,35.1 41,31.7 42.5,33.2 37.6,38.1"), h: R(8, 12, 10, 2.5, 1.2) },
};

export const hasIcon3D = (name) => Boolean(ICONS[name]);

/**
 * Icon 3D trong ô "gối". size = cạnh ô (px). round = ô tròn. bare = không có ô nền
 * (hình to gần hết khung).
 */
export const Icon3D = ({ name, size = 48, round = false, bare = false, className, style }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ic = ICONS[name] || ICONS.other;
  const A = THEME.tones[ic.A];
  const B = THEME.tones[ic.B];
  const sp = THEME.spark;
  const wh = THEME.white;
  const goi = !bare;
  const r = round ? Math.round(size / 2) : Math.round(size * 0.28);
  const g = Math.round(size * (goi ? 0.68 : 0.94));
  const id = `i3${uid}`;
  const grad = (key, c, mid = 0.55) => (
    <linearGradient id={`${id}${key}`} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={c.hi} />
      <stop offset={mid} stopColor={c.base} />
      <stop offset="1" stopColor={c.lo} />
    </linearGradient>
  );
  const path = (d, fill, extra) => (d ? <path d={d} fill={fill} {...extra} /> : null);
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{
        position: "relative",
        flex: "none",
        width: size,
        height: size,
        borderRadius: r,
        background: goi ? THEME.goiBg : "transparent",
        boxShadow: goi ? THEME.goiSh : "none",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        ...style,
      }}
    >
      <svg width={g} height={g} viewBox="0 0 48 48" style={{ overflow: "visible", display: "block" }} aria-hidden="true">
        <defs>
          {grad("a", A)}
          {grad("b", B)}
          {grad("w", wh, 0.6)}
          {grad("s", sp, 0.5)}
        </defs>
        <ellipse cx="24" cy="46" rx="15" ry="2.4" fill={rgba(A.lo, 0.28)} />
        <g transform="translate(0 1.7)">
          {path(ic.W, THEME.backW)}
          {path(ic.a, A.lo)}
          {path(ic.b, B.lo)}
          {path(ic.s, sp.lo)}
        </g>
        {path(ic.W, `url(#${id}w)`)}
        {path(ic.a, `url(#${id}a)`)}
        {path(ic.b, `url(#${id}b)`)}
        {path(ic.w2, `url(#${id}w)`)}
        {path(ic.s, `url(#${id}s)`)}
        {path(ic.k, A.lo)}
        {path(ic.h, "#fff", { fillOpacity: 0.6 })}
      </svg>
    </span>
  );
};

// Tên icon AppLink (Material, cán bộ chọn ở AdminWeb → "Icon & liên kết MiniApp") → icon 3D.
// overrides: cùng 1 tên icon nhưng khác nghĩa theo khu vực (vd. "campaign" ở Tiện ích nhanh là
// "Phản ánh của tôi", ở Dịch vụ là "Phản ánh - Kiến nghị").
const APP_ICON_TO_3D = {
  storm: "disaster", thunderstorm: "disaster", flood: "disaster",
  campaign: "myreport", volunteer_activism: "subsidy", notifications: "bell",
  map: "map", location_on: "map", storefront: "business", store: "business",
  theater_comedy: "culture", temple_buddhist: "culture", travel_explore: "travel", landscape: "travel",
  groups: "population", diversity_3: "population", vaccines: "health", medical_services: "medical",
  rate_review: "feedback", forum: "feedback", chat: "zalo",
  holiday_village: "village", home_work: "village", call: "contact", phone: "contact",
  qr_code_2: "qr", qr_code: "qr", computer: "digitalclass", school: "edu",
  star: "survey", fact_check: "survey", schedule: "schedule", alarm: "schedule",
  account_balance: "publicsvc", public: "data", database: "data",
  auto_awesome: "ai", smart_toy: "ai", search: "lookup", folder_open: "lookup",
  description: "procedures", article: "policy", bolt: "power", electric_bolt: "power",
  badge: "vneid", language: "web", mail: "mail",
};
export const SERVICE_ICON_OVERRIDES = { campaign: "report", description: "policy" };

export const icon3DFor = (appIcon, overrides) => (overrides && overrides[appIcon]) || APP_ICON_TO_3D[appIcon] || null;

// Icon của 1 mục AppLink: icon 3D nếu có, tên lạ thì icon Material trong ô "gối" cùng cỡ.
export const AppIcon3D = ({ icon, size = 48, overrides }) => {
  const key = icon3DFor(icon, overrides);
  if (key) return <Icon3D name={key} size={size} />;
  return (
    <span
      aria-hidden="true"
      style={{
        flex: "none",
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: THEME.goiBg,
        boxShadow: THEME.goiSh,
        color: "#1F5A3C",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} className="i24" />
    </span>
  );
};

export default Icon3D;
