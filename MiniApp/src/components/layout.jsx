import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Icons3DDefs } from "./ns/ns-icons3d.jsx";
import { QpIcon, QP } from "./qp/qp.jsx";

// "Hiến kế" tạm ẩn khỏi điều hướng — trang /hien-ke chưa có backend lưu dữ
// liệu thật (bấm gửi chỉ alert() rồi mất), để dân bấm vào sẽ tưởng đã gửi
// thành công nhưng không ai nhận được. Route/trang vẫn còn trong code, chỉ bỏ
// lối vào cho tới khi nối API thật.
//
// Thanh dưới theo bộ "Quế Phước Số – Giao diện mới": nền trắng, mục đang chọn có
// viên xanh #8CC63F sau icon. Ở trang con (không thuộc tab nào) không mục nào sáng.
const TABS = [
  { key: "/", label: "Trang chủ", icon: "home" },
  { key: "/dich-vu", label: "Tiện ích", icon: "tools" },
  { key: "/phan-anh", label: "Phản ánh", icon: "megaphone", also: ["/phan-anh-cua-toi"] },
  { key: "/lien-he", label: "Hỗ trợ", icon: "headset", also: ["/tro-ly-so"] },
  { key: "/cong-dan", label: "Tài khoản", icon: "user", also: ["/tich-diem"] },
];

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
      <nav className="qp-nav" aria-label="Điều hướng chính">
        {TABS.map((tab, i) => {
          const on = i === activeIndex;
          return (
            <button
              key={tab.key}
              type="button"
              className={`qp-nav__item${on ? " is-on" : ""}`}
              aria-current={on ? "page" : undefined}
              onClick={() => {
                if (location.pathname !== tab.key) navigate(tab.key);
              }}
            >
              <span className="qp-nav__pill">
                <QpIcon name={tab.icon} size={22} color={on ? QP.inkGreen : QP.muted} sw={on ? 2.2 : 2} />
              </span>
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
