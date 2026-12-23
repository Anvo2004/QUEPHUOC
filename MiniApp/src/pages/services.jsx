import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import Icon from "../components/icon.jsx";
import {
  QpHero,
  QpBody,
  QpHeroStats,
  QpSegment,
  QpSectionTitle,
  QpTile,
  QpPng,
  QpIcon,
  pngForAppIcon,
} from "../components/qp/qp.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal, filterAllowedLinks } from "../utils/open-external.js";
import { useSite } from "../data/site-context.jsx";

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "online", label: "Trực tuyến" },
  { key: "offline", label: "Trực tiếp" },
];

// Icon 3D (PNG) theo tên icon AppLink; tên lạ rơi về icon Material trong ô trắng.
const IconBox = ({ name, size = 48 }) => {
  const png = pngForAppIcon(name);
  return png ? (
    <QpPng src={png} size={size} radius={Math.round(size * 0.29)} />
  ) : (
    <span className="qp-qtile__fb" style={{ width: size, height: size }}>
      <Icon name={name} className="i22" />
    </span>
  );
};

const ServicesPage = () => {
  const navigate = useNavigate();
  const { names: n, guide } = useSite();
  const steps = Array.isArray(guide.steps) ? guide.steps : [];
  const heroStats = Array.isArray(guide.stats) ? guide.stats : [];
  const [filter, setFilter] = useState("all");
  const [services, setServices] = useState([]);
  const [portalLinks, setPortalLinks] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/app-links?section=service`)
      .then((res) => res.json())
      .then((data) => setServices(data.items || []))
      .catch(() => setServices([]));
    fetch(`${API_BASE_URL}/api/public/app-links?section=portal`)
      .then((res) => res.json())
      .then((data) => setPortalLinks(data.items || []))
      .catch(() => setPortalLinks([]));
  }, []);

  const shown = filterAllowedLinks(services).filter((s) => filter === "all" || s.type === filter);
  const open = (item) => (item.path ? navigate(item.path) : item.href ? openExternal(item.href) : null);

  return (
    <Page className="qp-page">
      <QpHero
        back={false}
        eyebrow={guide.eyebrow || n.appName}
        title={guide.heading || "Tiện ích"}
        desc={n.phrase ? `Thủ tục hành chính ${n.phrase}` : ""}
        photo={3}
      >
        <QpHeroStats
          items={[
            ...heroStats.slice(0, 2).map((st) => ({ value: st.value, label: st.label })),
            { value: services.length || "—", label: "Nhóm dịch vụ" },
          ]}
        />
      </QpHero>

      <QpBody>
        {steps.length > 0 && (
          <div className="qp-card qp-pad qp-rule">
            <div className="qp-rule__head">
              <QpTile icon="info" tone="amber" size={36} radius={12} />
              <h2 className="qp-rule__title" style={{ fontSize: 16 }}>{steps.length} bước nộp hồ sơ trực tuyến</h2>
            </div>
            <ol className="qp-vsteps">
              {steps.map((step, i) => (
                <li key={step} className={i === steps.length - 1 ? "is-last" : ""}>
                  <span className="qp-vsteps__no">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <QpSegment
          options={FILTERS.map((f) => ({ value: f.key, label: f.label }))}
          value={filter}
          onChange={setFilter}
          ariaLabel="Lọc dịch vụ"
        />

        <div className="qp-svc-grid">
          {shown.map((s) => (
            <button key={s._id} type="button" className="qp-card qp-svc" onClick={() => open(s)} disabled={!s.path && !s.href}>
              <IconBox name={s.icon} />
              <span className="qp-svc__nm">{s.label}</span>
              <span className={`qp-pill ${s.type === "online" ? "" : "qp-pill--orange"}`}>
                <i className="qp-pill__dot" />
                {s.type === "online" ? "Trực tuyến" : "Trực tiếp"}
              </span>
            </button>
          ))}
        </div>

        {filterAllowedLinks(portalLinks).length > 0 && (
          <section style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
            <QpSectionTitle icon="network" tone="green">Cổng dịch vụ công</QpSectionTitle>
            <div className="qp-card qp-list">
              {filterAllowedLinks(portalLinks).map((link) => (
                <button
                  key={link._id}
                  type="button"
                  className="qp-row"
                  onClick={() => open(link)}
                  disabled={!link.path && !link.href}
                >
                  <IconBox name={link.icon} size={44} />
                  <span className="qp-row__text">
                    <span className="qp-row__title">
                      {link.label}
                      {link.badge && <span className="qp-pill qp-pill--orange" style={{ marginLeft: 6, padding: "2px 8px" }}>{link.badge}</span>}
                    </span>
                    {link.description && <span className="qp-row__sub">{link.description}</span>}
                  </span>
                  <QpIcon name="chevron" size={20} color="#8A9A7A" sw={2.2} />
                </button>
              ))}
            </div>
          </section>
        )}
      </QpBody>
    </Page>
  );
};

export default ServicesPage;
