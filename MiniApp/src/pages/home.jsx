import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import { followOA, getUserInfo } from "zmp-sdk/apis";
import { isLinked, updateProfile } from "../data/citizen.js";
import Icon from "../components/icon.jsx";
import HomeSearch from "../components/home-search.jsx";
import { QpPhotoScene } from "../components/ns/ns-scenes.jsx";
import { useCountUp, fmtInt, fmtDec } from "../components/ns/ns-util.js";
import { QpHills, QpIcon, QpPng, QpTile, QpSectionTitle, QP, pngForAppIcon } from "../components/qp/qp.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal } from "../utils/open-external.js";
import useNews from "../data/use-news.js";
import { useSite } from "../data/site-context.jsx";
import logo from "../static/logo-quephuoc.png";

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
// Ô tiện ích: icon 3D (PNG) của bộ giao diện mới theo tên icon AppLink; tên lạ do cán bộ
// tự thêm thì rơi về icon Material trong ô trắng cùng cỡ.
const Tile = ({ item, onOpen }) => {
  const png = pngForAppIcon(item.icon);
  return (
    <button type="button" className="qp-qtile" onClick={() => onOpen(item)}>
      {png ? (
        <QpPng src={png} size={56} radius={16} />
      ) : (
        <span className="qp-qtile__fb">
          <Icon name={item.icon} className="i24" />
        </span>
      )}
      <span className="qp-qtile__lb">{item.label}</span>
    </button>
  );
};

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

  return (
    <Page className="qp-page">
      {/* Phần đầu xanh của thiết kế, nền là ảnh xã chạy luân phiên (QpPhotoScene). */}
      <header className="qp-home-hero">
        <QpPhotoScene start={0} />
        <QpHills />
        <div className="qp-home-brand">
          <img src={n.logoUrl || logo} alt={`Logo ${n.phrase}`} width="60" height="60" className="qp-home-logo" />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <h1 className="qp-home-title">{n.title}</h1>
            <span className="qp-home-sub">
              <i />
              {[n.province, n.badge].filter(Boolean).join(" · ")}
            </span>
          </div>
        </div>
        <HomeSearch />
      </header>

      <div className="qp-stats">
        <div><b>{fmtInt(pop)}</b><span>Dân số</span></div>
        <div><b>{danSo.soThon != null ? fmtInt(danSo.soThon) : "—"}</b><span>Thôn</span></div>
        <div><b>{fmtDec(area)}</b><span>Diện tích (km²)</span></div>
        <div><b>{danSo.hoDan != null ? fmtInt(danSo.hoDan) : "—"}</b><span>Hộ dân</span></div>
      </div>

      <main className="qp-home-main">
        <section>
          <QpSectionTitle icon="zap" tone="orange">Tiện ích nhanh</QpSectionTitle>
          {quickLinks.length > 0 && (
            <div className="qp-qgrid">
              {quickLinks.map((item) => (
                <Tile key={item._id} item={item} onOpen={openLink} />
              ))}
            </div>
          )}
        </section>

        {(digitalTransform.title || digitalTransform.tags) && (
          <button
            type="button"
            className="qp-banner"
            onClick={() => (digitalTransform.href ? openExternal(digitalTransform.href) : navigate("/tro-ly-so"))}
          >
            <QpTile icon="network" tone="amber" size={48} />
            <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="qp-banner__t">{digitalTransform.title}</span>
              <span className="qp-banner__s">{(digitalTransform.tags || []).join(" · ")}</span>
            </span>
            <QpIcon name="chevron" size={20} color="#FFFFFF" sw={2.4} />
          </button>
        )}

        <section>
          <QpSectionTitle
            icon="news"
            tone="green"
            action={
              <button type="button" className="qp-link" onClick={() => navigate("/tin-tuc")}>
                Xem thêm
              </button>
            }
          >
            Tin tức mới nhất
          </QpSectionTitle>
          <div className="qp-news">
            {news.slice(0, 6).map((item, i) => (
              <article
                className="qp-nc"
                key={item.id}
                onClick={item.link ? () => openExternal(item.link) : undefined}
                role={item.link ? "button" : undefined}
                tabIndex={item.link ? 0 : undefined}
                style={item.link ? { cursor: "pointer" } : undefined}
              >
                <div className="qp-nc__img">
                  {item.image && <img src={item.image} alt={item.title} loading="lazy" />}
                </div>
                <div className="qp-nc__body">
                  {item.tag && <span className={`qp-nc__tag${i % 2 ? " qp-nc__tag--g" : ""}`}>{item.tag}</span>}
                  <h3 className="qp-nc__title">{item.title}</h3>
                  <span className="qp-meta">
                    <QpIcon name="clock" size={14} color={QP.muted} />
                    {item.date || "—"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="qp-oa">
          <div className="qp-oa__head">
            <QpPng name="chat" size={48} radius={13} />
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span className="qp-oa__t">Theo dõi {oa.name || "Zalo OA"}</span>
              {oa.description && <span className="qp-oa__s">{oa.description}</span>}
            </div>
          </div>
          <button
            type="button"
            className={`qp-oa__btn${followed ? "" : " qp-oa__btn--follow"}`}
            onClick={followed ? undefined : handleFollowOA}
            disabled={followed}
          >
            {followed && <QpIcon name="check" size={18} color={QP.deep} sw={2.6} />}
            {followed ? "Đã quan tâm" : "Quan tâm"}
          </button>
        </div>

        <section>
          <QpSectionTitle icon="alert" tone="orange">Thông báo quan trọng</QpSectionTitle>
          <div className="qp-card qp-list">
            <button type="button" className="qp-row" onClick={() => navigate("/lien-he")}>
              <QpTile icon="headset" tone="green" size={44} />
              <span className="qp-row__text">
                <span className="qp-row__title">Cần hỗ trợ từ UBND xã?</span>
                <span className="qp-row__sub">
                  {contact.hotline || contact.phone ? `Hotline: ${contact.hotline || contact.phone}` : "Nhấn để xem thông tin liên hệ"}
                </span>
              </span>
              <QpIcon name="chevron" size={20} color="#8A9A7A" sw={2.2} />
            </button>
            {notices.length === 0 && (
              <button type="button" className="qp-row" onClick={() => navigate("/thong-bao")}>
                <QpTile icon="bell" tone="orange" size={44} />
                <span className="qp-row__text">
                  <span className="qp-row__title">Thông báo của xã</span>
                  <span className="qp-row__sub">Trợ cấp xã hội và các thông báo khác</span>
                </span>
                <QpIcon name="chevron" size={20} color="#8A9A7A" sw={2.2} />
              </button>
            )}
            {notices.map((it) => (
              <button type="button" className="qp-row" key={it._id} onClick={() => navigate("/thong-bao")}>
                <QpTile icon="bell" tone="orange" size={44} />
                <span className="qp-row__text">
                  <span className="qp-row__title qp-clamp2">{it.title}</span>
                  {it.content && <span className="qp-row__sub qp-clamp2">{it.content}</span>}
                </span>
                <QpIcon name="chevron" size={20} color="#8A9A7A" sw={2.2} />
              </button>
            ))}
          </div>
        </section>
      </main>
    </Page>
  );
};

export default HomePage;
