import React, { useEffect, useState } from "react";
import { Page } from "zmp-ui";
import { QpHero, QpBody, QpButton, QpIcon, QpPng, QP } from "../components/qp/qp.jsx";
import { openExternal } from "../utils/open-external.js";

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
      "body.cti-show .qp-nav{display:none!important}",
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
    <Page className="qp-page">
      <QpHero png="sparkle" title="Trợ lý Công dân số" desc="Hỏi đáp thủ tục, dịch vụ công mọi lúc." />
      <QpBody>
        <div className="qp-ai">
          <span className="qp-ai__eyebrow">Danang AI</span>
          <h2 className="qp-ai__title">Xin chào! Bạn cần hỗ trợ gì?</h2>
          <p className="qp-ai__desc">Trợ lý số trả lời tự động 24/7, có thể chuyển sang cán bộ hỗ trợ khi cần.</p>
          <QpButton icon="chat" onClick={() => openExternal(CHATIVE_PAGE)}>
            Bắt đầu trò chuyện
          </QpButton>
        </div>

        <div className="qp-card qp-list">
          <div className="qp-ai__lab">Bạn có thể hỏi về</div>
          {TOPICS.map((topic) => (
            <button key={topic} type="button" className="qp-row" onClick={() => openExternal(CHATIVE_PAGE)}>
              <QpPng name="chat" size={44} radius={13} />
              <span className="qp-row__text">
                <span className="qp-row__title">{topic}</span>
              </span>
              <QpIcon name="arrow" size={20} color={QP.orange} sw={2.4} />
            </button>
          ))}
        </div>

        <p className="qp-note">
          <QpIcon name="info" size={16} color={QP.muted} style={{ marginTop: 1 }} />
          <span>
            {ready ? "Bạn cũng có thể bấm biểu tượng chat ở góc dưới màn hình. " : ""}
            Lần đầu trò chuyện, trợ lý sẽ hỏi tên và email để tiện liên hệ lại. Câu trả lời của AI có thể chưa
            chính xác — với thủ tục quan trọng, vui lòng liên hệ trực tiếp UBND xã.
          </span>
        </p>
      </QpBody>
    </Page>
  );
};

export default AssistantPage;
