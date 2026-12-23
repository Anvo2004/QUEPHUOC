import React from "react";
import { createRoot } from "react-dom/client";
import App from "./app.jsx";
import { installBootWatch, RootErrorBoundary } from "./components/boot-guard.jsx";
import "zmp-ui/zaui.css";
import "./css/app.scss";
import "./css/ns.css";
import "./css/ns-legacy.css";
// Bộ giao diện "Quế Phước Số" + font Be Vietnam Pro tự host (WebView Zalo chặn Google Fonts).
import "@fontsource/be-vietnam-pro/vietnamese-400.css";
import "@fontsource/be-vietnam-pro/vietnamese-500.css";
import "@fontsource/be-vietnam-pro/vietnamese-600.css";
import "@fontsource/be-vietnam-pro/vietnamese-700.css";
import "@fontsource/be-vietnam-pro/vietnamese-800.css";
import "@fontsource/be-vietnam-pro/vietnamese-900.css";
import "@fontsource/be-vietnam-pro/latin-400.css";
import "@fontsource/be-vietnam-pro/latin-500.css";
import "@fontsource/be-vietnam-pro/latin-600.css";
import "@fontsource/be-vietnam-pro/latin-700.css";
import "@fontsource/be-vietnam-pro/latin-800.css";
import "@fontsource/be-vietnam-pro/latin-900.css";
import "./css/qp.css";

// Lỗi lúc chạy (nhất là trong Zalo, không có console) hiện ra màn hình thay vì trắng trang.
installBootWatch();
createRoot(document.getElementById("app")).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
