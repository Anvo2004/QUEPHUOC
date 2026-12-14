import React, { useEffect, useState } from "react";
import { Page, Header } from "zmp-ui";
import { openExternal } from "../utils/open-external.js";
import { css } from "../components/ns/ns-util.js";

// ============================================================
// Trợ lý Công dân số = chatbot Chative ("Danang AI"), nhúng bằng đoạn mã
// livechat do xã cung cấp (2026-12-14):
//   <script src="https://messenger.svc.chative.io/static/v1.0/channels/<kênh>/messenger.js?mode=livechat" defer>
//
// - Script chỉ nạp khi vào trang này (lần đầu), bong bóng chat chỉ hiện ở trang
//   này: rời trang thì ẩn iframe của widget (CSS `body:not(.cti-show)` bên dưới),
//   quay lại thì hiện lại — Chative KHÔNG có lệnh shutdown/boot lại an toàn nên
//   không gỡ hẳn script.
// - Chative không có API mở khung chat từ code (nút bong bóng nằm trong iframe
//   của Chative) → nút "Bắt đầu trò chuyện" mở trang chat độc lập của kênh bằng
//   openWebview. Đường này chạy được cả khi WebView Zalo chặn iframe ngoài.
// - Zalo Mini App thật: cần khai báo domain `messenger.svc.chative.io` trong
//   Zalo Mini App Console (Cấu hình → Domain) thì bong bóng chat mới hiện.
// - Form Tên/Email/Điện thoại trước khi chat là cấu hình bên Chative, không ở đây.
// ============================================================
const CHATIVE_CHANNEL = "scb775aa9-bba8-4cdb-8ae2-4dd283959fb3";
const CHATIVE_SCRIPT = `https://messenger.svc.chative.io/static/v1.0/channels/${CHATIVE_CHANNEL}/messenger.js?mode=livechat`;
const CHATIVE_PAGE = `https://messenger.svc.chative.io/${CHATIVE_CHANNEL}`;
const SCRIPT_ID = "chative-messenger";
const STYLE_ID = "chative-visibility";

// Khối gốc của widget (chứa cả nút bong bóng lẫn iframe) — gắn thuộc tính
// data-cti-root để CSS ẩn được cả khối khi rời trang. Chạy độc lập với vòng
// đời trang: widget có thể nạp xong SAU khi người dùng đã rời trang.
function markWidgetRoot() {
  const frame = document.querySelector("iframe[data-cti-id]");
  if (!frame) return false;
  let el = frame;
  while (el.parentElement && el.parentElement !== document.body) el = el.parentElement;
  el.setAttribute("data-cti-root", "");
  return true;
}

function ensureChativeLoaded() {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "body:not(.cti-show) [data-cti-root],body:not(.cti-show) iframe[data-cti-id]{display:none!important}",
      // Trang Trợ lý: ẩn thanh tab dưới để bong bóng chat không đè lên.
      "body.cti-show .ns-bar{display:none!important}",
    ].join("");
    document.head.appendChild(style);
  }
  if (document.getElementById(SCRIPT_ID)) return;
  const s = document.createElement("script");
  s.id = SCRIPT_ID;
  s.src = CHATIVE_SCRIPT;
  s.defer = true;
  document.body.appendChild(s);

  let tries = 0;
  const t = setInterval(() => {
    tries += 1;
    if (markWidgetRoot() || tries > 120) clearInterval(t);
  }, 500);
}

const TOPICS = [
  "Thủ tục hành chính: giấy tờ cần chuẩn bị, lệ phí, thời gian giải quyết",
  "Nộp hồ sơ trực tuyến trên Cổng Dịch vụ công",
  "Thông tin, chính sách của thành phố Đà Nẵng",
];

const AssistantPage = () => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Ghi nhớ class của <body> để trả lại khi rời trang — widget có thể khoá
    // cuộn trang (thêm class vào body) lúc đang mở khung chat toàn màn hình.
    const bodyClass = document.body.className;
    ensureChativeLoaded();
    document.body.classList.add("cti-show");

    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      if (markWidgetRoot() || tries > 20) {
        setReady(Boolean(document.querySelector("iframe[data-cti-id]")));
        clearInterval(t);
      }
    }, 500);

    return () => {
      clearInterval(t);
      document.body.className = bodyClass;
      document.body.classList.remove("cti-show");
    };
  }, []);

  return (
    <Page className="ns-page">
      <Header title="Trợ lý Công dân số" />
      <div className="ns-root" style={css("min-height:auto;padding:calc(var(--zaui-safe-area-inset-top,0px) + 44px + 16px) 16px 140px")}>
        <div
          className="ns-card"
          style={css("padding:22px 20px;background:linear-gradient(160deg,#0F4C93,#1F7FD0);color:#fff")}
        >
          <div style={css("font-size:13px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:#CFE3F8")}>
            Danang AI
          </div>
          <h2 style={css("margin:8px 0 6px;font-size:22px;font-weight:800;line-height:1.2;color:#fff")}>
            Xin chào! Bạn cần hỗ trợ gì?
          </h2>
          <p style={css("margin:0;font-size:13.5px;line-height:1.5;color:#DCEBFA")}>
            Trợ lý số trả lời tự động 24/7, có thể chuyển sang cán bộ hỗ trợ khi cần.
          </p>
          <button
            type="button"
            className="ns-btn"
            style={css("display:block;width:100%;margin-top:18px;text-align:center;background:#fff;color:#0F4C93")}
            onClick={() => openExternal(CHATIVE_PAGE)}
          >
            Bắt đầu trò chuyện
          </button>
        </div>

        <div className="ns-card" style={css("margin-top:14px;padding:18px 20px")}>
          <div style={css("font-size:15px;font-weight:700;color:#0B2540")}>Bạn có thể hỏi về</div>
          <ul style={css("margin:10px 0 0;padding-left:18px;font-size:13.5px;line-height:1.6;color:#3A5573")}>
            {TOPICS.map((topic) => (
              <li key={topic}>{topic}</li>
            ))}
          </ul>
        </div>

        <p style={css("margin:16px 4px 0;font-size:12.5px;line-height:1.5;color:#6B819A")}>
          {ready
            ? "Bạn cũng có thể bấm biểu tượng chat ở góc dưới màn hình. "
            : ""}
          Lần đầu trò chuyện, trợ lý sẽ hỏi tên và email để tiện liên hệ lại. Câu trả lời của AI
          có thể chưa chính xác — với thủ tục quan trọng, vui lòng liên hệ trực tiếp UBND xã.
        </p>
      </div>
    </Page>
  );
};

export default AssistantPage;
