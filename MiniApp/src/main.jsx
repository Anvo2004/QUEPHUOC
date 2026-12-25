import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app.jsx";
import { installBootWatch, RootErrorBoundary } from "./components/boot-guard.jsx";
import "zmp-ui/zaui.css";
import "./css/app.scss";
import "./css/ns.css";
import "./css/ns-legacy.css";
// Font Be Vietnam Pro tự host (chỉ WOFF2, 400–800) — xem css/fonts.css.
import "./css/fonts.css";
import "./css/qp.css";
// Giao diện Sơn thủy (5 tab chính + thanh tab) — nạp sau qp.css để thắng luật cũ.
import "./css/sonthuy.css";

// Lỗi lúc chạy (nhất là trong Zalo, không có console) hiện ra màn hình thay vì trắng trang.
installBootWatch();
createRoot(document.getElementById("app")).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
