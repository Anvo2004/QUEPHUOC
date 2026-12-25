import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import { openChat } from "zmp-sdk/apis";
import { QpBody, QpLoading } from "../components/qp/qp.jsx";
import Icon3D from "../components/st/icon3d.jsx";
import { StHero, StHeroText, StSection } from "../components/st/st-ui.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal, isAllowedUrl } from "../utils/open-external.js";
import SiteLogo from "../components/site-logo.jsx";
import { useSite } from "../data/site-context.jsx";
import { fmtInt, fmtDec } from "../components/ns/ns-util.js";

const PHONE = "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2";
const Line = ({ d, size = 18, color = "currentColor", width = 2.2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const ContactPage = () => {
  const navigate = useNavigate();
  const { names: n, info, loaded } = useSite();
  const loading = !loaded;
  const [copied, setCopied] = useState(false);
  const [aiLink, setAiLink] = useState(null);
  const [danSo, setDanSo] = useState({});

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/app-links?section=portal`)
      .then((res) => res.json())
      .then((data) => {
        const items = data.items || [];
        setAiLink(items.find((i) => i.icon === "smart_toy") || null);
      })
      .catch(() => setAiLink(null));
    fetch(`${API_BASE_URL}/api/public/dan-so`)
      .then((res) => res.json())
      .then((data) => setDanSo(data || {}))
      .catch(() => setDanSo({}));
  }, []);

  const c = info?.contact || {};
  const oa = info?.zaloOA || {};
  const phone = c.hotline || c.phone;
  const tel = (phone || "").replace(/[^\d+]/g, "");
  // Bản đồ số Đà Nẵng (bando.danang.gov.vn — .gov.vn nên không bị Zalo từ chối
  // khi kiểm duyệt như bản đồ thứ 3), lọc theo xã qua query ?ward=.
  const mapsHref = n.mapUrl;

  async function copyEmail() {
    if (!c.email) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(c.email);
      } else {
        const ta = document.createElement("textarea");
        ta.value = c.email;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      /* WebView không cho ghi clipboard — bỏ qua, không báo lỗi */
    }
  }

  function openZaloOA() {
    if (!oa.id) return;
    openChat({ type: "oa", id: String(oa.id) }).catch(() => {});
  }

  // "Hỏi đáp AI": dùng mục trợ lý trong "Cổng dịch vụ công" (AdminWeb → Icon & liên kết, mục portal).
  // Mặc định mở trang Trợ lý số NỘI BỘ (chatbot nhúng ngay trong app). Chỉ mở trang ngoài khi link
  // thuộc tên miền được phép (.gov.vn / danh sách SiteInfo) — Zalo cấm điều hướng ra trang thứ 3.
  function openAI() {
    if (aiLink?.href && isAllowedUrl(aiLink.href)) openExternal(aiLink.href);
    else navigate(aiLink?.path || "/tro-ly-so");
  }

  const hero = (
    <StHero start={4} minHeight={230} dots={70}>
      <div className="st-hero__pad">
        <StHeroText
          eyebrow="Luôn sẵn sàng hỗ trợ"
          title="Liên hệ & Hỗ trợ"
          desc={loading ? "" : [c.officeName || n.office, n.province].filter(Boolean).join(" · ")}
        />
      </div>
    </StHero>
  );

  if (loading) {
    return (
      <Page className="qp-page st-page">
        {hero}
        <QpBody>
          <QpLoading />
        </QpBody>
      </Page>
    );
  }

  return (
    <Page className="qp-page st-page">
      {hero}
      <main className="st-main st-main--tight">
        <section className="st-card st-info st-lift st-lift--40">
          <div className="st-info__head">
            <SiteLogo variant="card" />
            <h2 className="st-info__name">{c.officeName || n.office}</h2>
          </div>

          <div className="st-info__row">
            <Icon3D name="map" size={48} />
            <span className="st-info__text">
              <span className="st-lab">Địa chỉ</span>
              <span className="st-val">{c.address || "Đang cập nhật"}</span>
            </span>
          </div>

          <button type="button" className="st-info__row" onClick={() => c.website && openExternal(`https://${c.website}`)} disabled={!c.website}>
            <Icon3D name="web" size={48} />
            <span className="st-info__text">
              <span className="st-lab">Website</span>
              <span className="st-val">{c.website || "Đang cập nhật"}</span>
            </span>
            {c.website && <Line d="M7 17 17 7M8 7h9v9" color="#6B7B66" />}
          </button>

          <div className="st-info__row">
            <Icon3D name="mail" size={48} />
            <span className="st-info__text">
              <span className="st-lab">Email</span>
              <span className="st-val st-val--wrap">
                {copied ? "Đã sao chép email" : c.email || "Đang cập nhật"}
              </span>
            </span>
            {c.email && (
              <button type="button" className="st-icbtn" aria-label="Sao chép email" onClick={copyEmail}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3D7514" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                  <rect x="8" y="8" width="12" height="12" rx="2" />
                  <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                </svg>
              </button>
            )}
          </div>

          {phone && (
            <a className="st-btn st-btn--call" href={`tel:${tel}`}>
              <Line d={PHONE} size={20} />
              Gọi ngay {phone}
            </a>
          )}
        </section>

        {c.policeStation?.address && (
          <section className="st-card st-info">
            <div className="st-info__row">
              <Icon3D name="security" size={48} />
              <span className="st-info__text">
                <span className="st-lab">{c.policeStation.name || "Công an xã"}</span>
                <span className="st-val">{c.policeStation.address}</span>
              </span>
            </div>
            {c.policeStation.phone && (
              <div className="st-info__row">
                <Icon3D name="contact" size={48} />
                <span className="st-info__text">
                  <span className="st-lab">Điện thoại trực ban</span>
                  <span className="st-val st-num">{c.policeStation.phone}</span>
                </span>
                <a className="st-icbtn" aria-label="Gọi trực ban" href={`tel:${c.policeStation.phone.replace(/[^\d+]/g, "")}`}>
                  <Line d={PHONE} color="#3D7514" width={2} />
                </a>
              </div>
            )}
          </section>
        )}

        <section>
          <StSection icon="support">Kênh hỗ trợ nhanh</StSection>
          <div className="st-ch-grid">
            <button type="button" className="st-card st-ch" onClick={openZaloOA} disabled={!oa.id}>
              <Icon3D name="zalo" size={54} />
              <span className="st-ch__text">
                <span className="st-ch__t">Zalo OA</span>
                <span className="st-ch__s">Chat trực tiếp với cán bộ xã</span>
              </span>
            </button>
            <button type="button" className="st-card st-ch" onClick={() => navigate("/phan-anh")}>
              <Icon3D name="report" size={54} />
              <span className="st-ch__text">
                <span className="st-ch__t">Gửi phản ánh</span>
                <span className="st-ch__s">Kèm ảnh, vị trí hiện tại</span>
              </span>
            </button>
            <button type="button" className="st-card st-ch" onClick={openAI}>
              <Icon3D name="ai" size={54} />
              <span className="st-ch__text">
                <span className="st-ch__t">Hỏi đáp AI</span>
                <span className="st-ch__s">Giải đáp thủ tục 24/7</span>
              </span>
            </button>
          </div>
        </section>

        <section className="st-place">
          <svg className="st-place__bg" viewBox="0 0 343 200" preserveAspectRatio="none" aria-hidden="true">
            <path d="M230 0C200 50 280 80 240 120C210 150 250 180 230 200" stroke="#7FD3E6" strokeOpacity=".45" strokeWidth="10" fill="none" strokeLinecap="round" />
            <path d="M0 170C80 150 170 190 343 160V200H0Z" fill="#8CC63F" fillOpacity=".22" />
            <circle cx="286" cy="70" r="6" fill="#FFD23F" />
            <circle cx="286" cy="70" r="14" fill="#FFD23F" fillOpacity=".25" />
          </svg>
          <span className="st-place__lab">{[n.title, n.province].filter(Boolean).join(" · ")}</span>
          <span className="st-place__num">{danSo.tongDanSo != null ? fmtInt(danSo.tongDanSo) : "—"}</span>
          <span className="st-place__sub">
            dân số (người){danSo.dienTichKm2 != null ? ` · ${fmtDec(danSo.dienTichKm2)} km²` : ""}
          </span>
          <div className="st-place__foot">
            <span className="st-place__cta">Xem vị trí trên Bản đồ số</span>
            <button type="button" className="st-pill-btn" onClick={() => mapsHref && openExternal(mapsHref)} disabled={!mapsHref}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              Chỉ đường
            </button>
          </div>
        </section>
      </main>
    </Page>
  );
};

export default ContactPage;
