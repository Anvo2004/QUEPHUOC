import React from "react";

// ============================================================
// Chống "màn hình trắng" trong Zalo: nếu app lỗi lúc chạy, hiện lỗi ra màn hình
// thay vì nền trắng trơn — để người dùng/cán bộ chụp màn hình gửi lại, biết đúng
// nguyên nhân (bản Development trong Zalo không có console để xem lỗi).
//
// - RootErrorBoundary: bắt lỗi khi React render (không có nó, 1 lỗi render là
//   React gỡ toàn bộ cây giao diện -> trắng trang).
// - installBootWatch(): ghi lại lỗi JS toàn cục; nếu sau vài giây #app vẫn rỗng
//   (app không vẽ được gì) thì mới hiện khung lỗi. Lỗi vặt khi app vẫn chạy bình
//   thường (vd. zmp-sdk `login` bị từ chối khi mở bằng trình duyệt) KHÔNG hiện.
// ============================================================

const errors = [];

function describe(err) {
  if (!err) return "Lỗi không rõ";
  if (typeof err === "string") return err;
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

function envLine() {
  const q = new URLSearchParams(window.location.search);
  return [`env=${q.get("env") || "-"}`, `version=${q.get("version") || "-"}`, navigator.userAgent].join(" · ");
}

function showOverlay(title, lines) {
  if (document.getElementById("boot-guard")) return;
  const box = document.createElement("div");
  box.id = "boot-guard";
  box.setAttribute(
    "style",
    "position:fixed;inset:0;z-index:99999;background:#fff;color:#1C2A12;padding:24px 18px;overflow:auto;" +
      "font:14px/1.5 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"
  );
  const h = document.createElement("div");
  h.setAttribute("style", "font-size:18px;font-weight:800;margin-bottom:8px");
  h.textContent = title;
  const p = document.createElement("div");
  p.setAttribute("style", "margin-bottom:12px;color:#4b5a3e");
  p.textContent = "Vui lòng chụp màn hình này gửi bộ phận kỹ thuật, sau đó bấm Tải lại.";
  const pre = document.createElement("pre");
  pre.setAttribute(
    "style",
    "white-space:pre-wrap;word-break:break-word;background:#F6F9F0;border:1px solid #E1E9D3;border-radius:10px;padding:10px;font-size:12px"
  );
  pre.textContent = [...lines, "", envLine()].join("\n");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Tải lại";
  btn.setAttribute(
    "style",
    "margin-top:14px;width:100%;padding:12px;border:0;border-radius:12px;background:#3E6B10;color:#fff;font-weight:700;font-size:15px"
  );
  btn.onclick = () => window.location.reload();
  box.append(h, p, pre, btn);
  document.body.appendChild(box);
}

export function installBootWatch(timeoutMs = 6000) {
  window.addEventListener("error", (e) => {
    errors.push(describe(e.error || e.message) + (e.filename ? ` @ ${e.filename.split("/").pop()}:${e.lineno}` : ""));
  });
  window.addEventListener("unhandledrejection", (e) => errors.push("Promise: " + describe(e.reason)));
  setTimeout(() => {
    const app = document.getElementById("app");
    if (app && app.children.length === 0) {
      showOverlay("Ứng dụng chưa khởi động được", errors.length ? errors.slice(0, 8) : ["(không ghi nhận được lỗi JS)"]);
    }
  }, timeoutMs);
}

export class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    const stack = String(info?.componentStack || "").trim().split("\n").slice(0, 6);
    showOverlay("Ứng dụng gặp lỗi", [describe(error), ...stack]);
  }

  render() {
    // Giữ #app có nội dung để installBootWatch không hiện trùng khung lỗi.
    return this.state.error ? <div /> : this.props.children;
  }
}
