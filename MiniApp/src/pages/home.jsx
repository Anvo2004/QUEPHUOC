import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import { followOA, getUserInfo } from "zmp-sdk/apis";
import { isLinked, updateProfile } from "../data/citizen.js";
import HomeSearch from "../components/home-search.jsx";
import { useCountUp, fmtInt, fmtDec } from "../components/ns/ns-util.js";
import Icon3D, { AppIcon3D } from "../components/st/icon3d.jsx";
import { StHero, StSection, StChevron, StRow } from "../components/st/st-ui.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal, filterAllowedLinks, isAllowedUrl } from "../utils/open-external.js";
import useNews from "../data/use-news.js";
import { useSite } from "../data/site-context.jsx";
import SiteLogo from "../components/site-logo.jsx";

// Số tile hiển thị sẵn; phần còn lại nằm trong khối "Tất cả" xổ ra.
// Trạng thái "đã quan tâm OA" nhớ trên máy (dùng chung khoá với tab Công dân) để mở lại
// app không bị hiện lại nút "Quan tâm"; sau đó đối chiếu với Zalo (getUserInfo().followedOA).
const FOLLOWED_KEY = "quephuoc_oa_followed";
const readFollowed = () => {
  try {
    return localStorage.getItem(FOLLOWED_KEY) === "1";
  } catch {
    return false;
  }
};
const writeFollowed = (v) => {
  try {
    if (v) localStorage.setItem(FOLLOWED_KEY, "1");
    else localStorage.removeItem(FOLLOWED_KEY);
  } catch {
    /* WebView chặn localStorage — bỏ qua */
  }
};
// Ô tiện ích: icon 3D (giao diện Sơn thủy) theo tên icon AppLink; tên lạ do cán bộ tự thêm
// thì rơi về icon Material trong ô cùng cỡ.
const Tile = ({ item, onOpen }) => (
  <button type="button" className="st-qtile" onClick={() => onOpen(item)}>
    <AppIcon3D icon={item.icon} size={54} />
    <span className="st-qtile__lb">{item.label}</span>
  </button>
);

const HomePage = () => {
  const navigate = useNavigate();
  const news = useNews();
  const { names: n, info: siteInfo, contact } = useSite();

  const [notices, setNotices] = useState([]);
  const [danSo, setDanSo] = useState({});
  const [quickLinks, setQuickLinks] = useState([]);
  const [followed, setFollowed] = useState(readFollowed);

  useEffect(() => {
    const get = (path, ok, fail) =>
      fetch(`${API_BASE_URL}/api/public/${path}`)
        .then((res) => res.json())
        .then(ok)
        .catch(fail);
    get("thong-bao", (d) => setNotices((d.items || []).slice(0, 2)), () => setNotices([]));
    get("dan-so", (d) => setDanSo(d || {}), () => setDanSo({}));
    get("app-links?section=quick_link", (d) => setQuickLinks(d.items || []), () => setQuickLinks([]));

    // Hỏi Zalo trạng thái quan tâm thật (không bật hộp thoại xin quyền).
    getUserInfo({})
      .then(({ userInfo }) => {
        if (typeof userInfo?.followedOA === "boolean") {
          setFollowed(userInfo.followedOA);
          writeFollowed(userInfo.followedOA);
        }
      })
      .catch(() => {});
  }, []);

  const pop = useCountUp(danSo.tongDanSo);
  const area = useCountUp(danSo.dienTichKm2);

  const digitalTransform = siteInfo.digitalTransform || {};
  const oa = siteInfo.zaloOA || {};

  const openLink = (item) => (item.href ? openExternal(item.href) : navigate(item.path));

  async function handleFollowOA() {
    if (!oa.id) return;
    try {
      await followOA({ id: String(oa.id) });
      setFollowed(true);
      writeFollowed(true);
      // Đồng bộ sang hồ sơ công dân (nếu đã liên kết) — không chặn nếu lỗi.
      if (isLinked()) updateProfile({ followedOA: true }).catch(() => {});
    } catch (e) {
      /* người dùng huỷ — không cần báo lỗi */
    }
  }

  const links = filterAllowedLinks(quickLinks);
  const hotline = contact.hotline || contact.phone;

  return (
    <Page className="qp-page st-page">
      {/* Phần đầu: ảnh xã chạy luân phiên như cũ (AdminWeb → Nội dung MiniApp → ảnh banner). */}
      <StHero start={0} minHeight={262} dots={80}>
        <div className="st-home-head">
          <div className="st-brand">
            <SiteLogo variant="home" />
            <div className="st-brand__text">
              <h1 className="st-brand__t">{n.title}</h1>
              <span className="st-brand__s">{[n.province, n.badge].filter(Boolean).join(" · ")}</span>
            </div>
          </div>
          <HomeSearch />
        </div>
      </StHero>

      <div className="st-stats">
        <div><b style={{ color: "#1F5A3C" }}>{fmtInt(pop)}</b><span>Dân số</span></div>
        <div><b style={{ color: "#1C7FA6" }}>{danSo.soThon != null ? fmtInt(danSo.soThon) : "—"}</b><span>Thôn</span></div>
        <div><b style={{ color: "#5E8F1E" }}>{fmtDec(area)}</b><span>Diện tích (km²)</span></div>
      </div>

      <main className="st-main">
        <section>
          <StSection icon="quick">Tiện ích nhanh</StSection>
          {links.length > 0 && (
            <div className="st-card st-qgrid">
              {links.map((item) => (
                <Tile key={item._id} item={item} onOpen={openLink} />
              ))}
            </div>
          )}
        </section>

        {(digitalTransform.title || digitalTransform.tags) && (
          <button
            type="button"
            className="st-promo"
            onClick={() => (digitalTransform.href && isAllowedUrl(digitalTransform.href) ? openExternal(digitalTransform.href) : navigate("/tro-ly-so"))}
          >
            <svg className="st-promo__bg" viewBox="0 0 343 84" preserveAspectRatio="none" aria-hidden="true">
              <path d="M150 84L210 40L245 62L290 24L343 58V84Z" fill="#fff" fillOpacity=".07" />
              <path d="M0 70C80 60 160 78 343 64V84H0Z" fill="#8CC63F" fillOpacity=".25" />
            </svg>
            <Icon3D name="transform" size={50} />
            <span className="st-promo__text">
              <span className="st-promo__t">{digitalTransform.title}</span>
              <span className="st-promo__s">{(digitalTransform.tags || []).join(" · ")}</span>
            </span>
            <StChevron color="#FFFFFF" size={20} />
          </button>
        )}

        <section>
          <StSection
            icon="news"
            action={
              <button type="button" className="st-link" onClick={() => navigate("/tin-tuc")}>
                Xem thêm
              </button>
            }
          >
            Tin tức mới nhất
          </StSection>
          <div className="st-news">
            {news.slice(0, 6).map((item, i) => (
              <article
                className="st-card st-nc"
                key={item.id}
                onClick={item.link ? () => openExternal(item.link) : undefined}
                role={item.link ? "button" : undefined}
                tabIndex={item.link ? 0 : undefined}
                style={item.link ? { cursor: "pointer" } : undefined}
              >
                <div className={`st-nc__img${i % 2 ? " st-nc__img--b" : ""}`}>
                  {item.image && <img src={item.image} alt={item.title} loading="lazy" />}
                </div>
                <div className="st-nc__body">
                  {item.tag && <span className={`st-tag${i % 2 ? " st-tag--g" : ""}`}>{item.tag}</span>}
                  <h3 className="st-nc__t">{item.title}</h3>
                  <span className="st-nc__d">{item.date || "—"}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="st-oa">
          <div className="st-oa__head">
            <Icon3D name="zalo" size={54} />
            <div className="st-oa__text">
              <h3 className="st-oa__t">Theo dõi {oa.name || "Zalo OA"}</h3>
              {oa.description && <p className="st-oa__s">{oa.description}</p>}
            </div>
          </div>
          <button
            type="button"
            className={`st-btn${followed ? " st-btn--done" : ""}`}
            onClick={followed ? undefined : handleFollowOA}
            disabled={followed}
          >
            {followed && (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m5 12 5 5 9-10" />
              </svg>
            )}
            {followed ? "Đã quan tâm" : "Quan tâm"}
          </button>
        </div>

        <section>
          <StSection icon="alert">Thông báo quan trọng</StSection>
          <div className="st-card st-list">
            <StRow
              icon="support"
              title="Cần hỗ trợ từ UBND xã?"
              sub={hotline ? `Hotline: ${hotline}` : "Nhấn để xem thông tin liên hệ"}
              onClick={() => navigate("/lien-he")}
            />
            {notices.length === 0 && (
              <StRow icon="bell" title="Thông báo của xã" sub="Trợ cấp xã hội và các thông báo khác" onClick={() => navigate("/thong-bao")} />
            )}
            {notices.map((it) => (
              <StRow
                key={it._id}
                icon="bell"
                title={<span className="qp-clamp2">{it.title}</span>}
                sub={it.content ? <span className="qp-clamp2">{it.content}</span> : null}
                onClick={() => navigate("/thong-bao")}
              />
            ))}
          </div>
        </section>
      </main>
    </Page>
  );
};

export default HomePage;
