import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Icons3DDefs } from "./ns/ns-icons3d.jsx";
import Icon3D from "./st/icon3d.jsx";

// "Hiến kế" tạm ẩn khỏi điều hướng — trang /hien-ke chưa có backend lưu dữ
// liệu thật (bấm gửi chỉ alert() rồi mất), để dân bấm vào sẽ tưởng đã gửi
// thành công nhưng không ai nhận được. Route/trang vẫn còn trong code, chỉ bỏ
// lối vào cho tới khi nối API thật.
const TABS = [
  { key: "/", label: "Trang chủ", d: "M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" },
  { key: "/dich-vu", label: "Dịch vụ", d: "M4 4h6v6H4Z M14 4h6v6h-6Z M4 14h6v6H4Z M14 14h6v6h-6Z" },
  // Nút giữa nổi to: Gửi phản ánh — chức năng dùng nhiều nhất, luôn trong tầm tay.
  { key: "/phan-anh", label: "Phản ánh", center: true },
  {
    key: "/lien-he",
    label: "Liên hệ",
    d: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  },
  { key: "/cong-dan", label: "Công dân", also: ["/tich-diem"], d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21a8 8 0 0 1 16 0" },
];

// Thanh tab trắng nổi (giao diện Sơn thủy): tab đang chọn là viên xanh rừng #1F5A3C chữ trắng;
// nút giữa là icon 3D Phản ánh trong vòng vàng nhạt. Ở trang con (không thuộc tab nào)
// không đánh dấu tab nào. CSS: .st-nav* trong css/sonthuy.css.
const Layout = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const activeIndex = TABS.findIndex(
    (t) => t.key === location.pathname || (t.also || []).includes(location.pathname)
  );

  return (
    <div className="layout">
      <Icons3DDefs />
      <div className="layout__content">{children}</div>
      <nav className="st-nav" aria-label="Điều hướng chính">
        {TABS.map((tab, i) => {
          const on = i === activeIndex;
          return tab.center ? (
            <button
              key={tab.key}
              type="button"
              className={`st-nav__fab${on ? " is-on" : ""}`}
              onClick={() => navigate(tab.key)}
              aria-label="Gửi phản ánh"
              aria-current={on ? "page" : undefined}
            >
              <span className="st-nav__ring">
                <Icon3D name="report" size={58} round />
              </span>
              <span className="st-nav__fab-lb">{tab.label}</span>
            </button>
          ) : (
            <button
              key={tab.key}
              type="button"
              className={`st-nav__tab${on ? " is-on" : ""}`}
              onClick={() => navigate(tab.key)}
              aria-current={on ? "page" : undefined}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={tab.d} />
              </svg>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
