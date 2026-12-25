import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import Icon3D, { AppIcon3D, SERVICE_ICON_OVERRIDES } from "../components/st/icon3d.jsx";
import { StHero, StHeroText, StSection, StRow } from "../components/st/st-ui.jsx";
import API_BASE_URL from "../data/api-config.js";
import { openExternal, filterAllowedLinks } from "../utils/open-external.js";
import { useSite } from "../data/site-context.jsx";

const FILTERS = [
  { key: "all", label: "Tất cả" },
  { key: "online", label: "Trực tuyến" },
  { key: "offline", label: "Trực tiếp" },
];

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

  const stats = [
    ...heroStats.slice(0, 2).map((st) => ({ value: st.value, label: st.label })),
    { value: services.length || "—", label: "Nhóm dịch vụ" },
  ];
  const portals = filterAllowedLinks(portalLinks);

  return (
    <Page className="qp-page st-page">
      <StHero start={3} minHeight={270} dots={30}>
        <div className="st-hero__pad">
          <StHeroText
            eyebrow={guide.eyebrow || n.appName}
            title={guide.heading || "Tiện ích"}
            desc={n.phrase ? `Thủ tục hành chính ${n.phrase}` : ""}
          />
          <div className="st-glass-stats">
            {stats.map((st) => (
              <div key={st.label}>
                <b>{st.value ?? "—"}</b>
                <span>{st.label}</span>
              </div>
            ))}
          </div>
        </div>
      </StHero>

      <main className="st-main st-main--tight">
        {steps.length > 0 && (
          <section className="st-card st-steps st-lift">
            <div className="st-steps__head">
              <Icon3D name="guide" size={36} />
              <h2 className="st-sec__t">{steps.length} bước nộp hồ sơ trực tuyến</h2>
            </div>
            <ol className="st-steps__list">
              {steps.map((step, i) => (
                <li key={step} className={i === steps.length - 1 ? "is-last" : ""}>
                  <span className="st-steps__no">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="st-card st-seg" role="tablist" aria-label="Lọc dịch vụ">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              className={filter === f.key ? "is-on" : ""}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="st-svc-grid">
          {shown.map((s) => (
            <button key={s._id} type="button" className="st-card st-svc" onClick={() => open(s)} disabled={!s.path && !s.href}>
              <AppIcon3D icon={s.icon} size={52} overrides={SERVICE_ICON_OVERRIDES} />
              <span className="st-svc__nm">{s.label}</span>
              <span className={`st-badge${s.type === "online" ? "" : " st-badge--o"}`}>
                <i />
                {s.type === "online" ? "Trực tuyến" : "Trực tiếp"}
              </span>
            </button>
          ))}
        </div>

        {portals.length > 0 && (
          <section>
            <StSection icon="transform">Cổng dịch vụ công</StSection>
            <div className="st-card st-list">
              {portals.map((link) => (
                <StRow
                  key={link._id}
                  iconNode={<AppIcon3D icon={link.icon} size={48} />}
                  title={
                    <>
                      {link.label}
                      {link.badge && <span className="st-badge st-badge--o st-badge--sm">{link.badge}</span>}
                    </>
                  }
                  sub={link.description}
                  onClick={() => open(link)}
                  disabled={!link.path && !link.href}
                />
              ))}
            </div>
          </section>
        )}
      </main>
    </Page>
  );
};

export default ServicesPage;
