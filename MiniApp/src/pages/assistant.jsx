import React, { useEffect, useState } from "react";
import { Page } from "zmp-ui";
import { QpHero, QpBody, QpButton, QpIcon, QpPng, QP } from "../components/qp/qp.jsx";
import { openExternal } from "../utils/open-external.js";
import { useSite } from "../data/site-context.jsx";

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
// - Mã kênh, tên trợ lý, chủ đề gợi ý: SiteInfo.assistant (AdminWeb → Nội dung MiniApp →
//   "Trợ lý Công dân số") — KHÔNG hardcode; chưa cấu hình thì trang báo chưa sẵn sàng.
// ============================================================
const chativeScript = (ch) => `https://messenger.svc.chative.io/static/v1.0/channels/${ch}/messenger.js?mode=livechat`;
const chativePage = (ch) => `https://messenger.svc.chative.io/${ch}`;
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

function ensureChativeLoaded(channel) {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "body:not(.cti-show) [data-cti-root],body:not(.cti-show) iframe[data-cti-id]{display:none!important}",
      // Trang Trợ lý: ẩn thanh tab dưới để bong bóng chat không đè lên.
      "body.cti-show .ns-bar,body.cti-show .qp-nav{display:none!important}",
    ].join("");
    document.head.appendChild(style);
  }
  if (document.getElementById(SCRIPT_ID)) return;
  const s = document.createElement("script");
  s.id = SCRIPT_ID;
  s.src = chativeScript(channel);
  s.defer = true;
  document.body.appendChild(s);

  let tries = 0;
  const t = setInterval(() => {
    tries += 1;
    if (markWidgetRoot() || tries > 120) clearInterval(t);
  }, 500);
}

const AssistantPage = () => {
  const [ready, setReady] = useState(false);
  const { info, loaded } = useSite();
  const cfg = info.assistant || {};
  const channel = (cfg.chativeChannel || "").trim();
  const topics = Array.isArray(cfg.topics) ? cfg.topics : [];
  const page = channel ? chativePage(channel) : "";

  useEffect(() => {
    if (!channel) return undefined;
    // Ghi nhớ class của <body> để trả lại khi rời trang — widget có thể khoá
    // cuộn trang (thêm class vào body) lúc đang mở khung chat toàn màn hình.
    const bodyClass = document.body.className;
    ensureChativeLoaded(channel);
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
  }, [channel]);

  return (
    <Page className="qp-page">
      <QpHero png="sparkle" title="Trợ lý Công dân số" desc="Hỏi đáp thủ tục, dịch vụ công mọi lúc." />
      <QpBody>
        <div className="qp-ai">
          {cfg.name && <span className="qp-ai__eyebrow">{cfg.name}</span>}
          <h2 className="qp-ai__title">Xin chào! Bạn cần hỗ trợ gì?</h2>
          {channel ? (
            <>
              <p className="qp-ai__desc">Trợ lý số trả lời tự động 24/7, có thể chuyển sang cán bộ hỗ trợ khi cần.</p>
              <QpButton icon="chat" onClick={() => openExternal(page)}>
                Bắt đầu trò chuyện
              </QpButton>
            </>
          ) : (
            <p className="qp-ai__desc">{loaded ? "Trợ lý số đang được cấu hình, vui lòng quay lại sau." : "Đang tải…"}</p>
          )}
        </div>

        {channel && topics.length > 0 && (
        <div className="qp-card qp-list">
          <div className="qp-ai__lab">Bạn có thể hỏi về</div>
          {topics.map((topic) => (
            <button key={topic} type="button" className="qp-row" onClick={() => openExternal(page)}>
              <QpPng name="chat" size={44} radius={13} />
              <span className="qp-row__text">
                <span className="qp-row__title">{topic}</span>
              </span>
              <QpIcon name="arrow" size={20} color={QP.orange} sw={2.4} />
            </button>
          ))}
        </div>
        )}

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
