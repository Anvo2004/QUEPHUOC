import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import { useSite } from "../data/site-context.jsx";
import { QpHero, QpBody, QpSegment, QpTile, QpIcon, QpEmpty, QpLoading, QP } from "../components/qp/qp.jsx";
import {
  fetchProgram,
  fetchTransactions,
  formatDateTime,
  isLinked,
  openCitizen,
  TYPE_LABELS,
} from "../data/citizen.js";

const TABS = [
  { key: "nhat-ky", label: "Nhật ký" },
  { key: "the-le", label: "Thể lệ" },
  { key: "quyen-loi", label: "Quyền lợi" },
];
const RULE_ORDER = ["register", "referrer", "survey", "feedback", "event", "exam"];

const TichDiemPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [needLink, setNeedLink] = useState(false);

  const { names: n } = useSite();
  const [tab, setTab] = useState(location.state?.tab || "nhat-ky");
  const [citizen, setCitizen] = useState(null);
  const [program, setProgram] = useState(null);
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProgram()
      .then((d) => setProgram(d.program))
      .catch(() => {});

    // KHÔNG xin quyền khi vừa mở trang (chính sách Zalo 6.1). Chưa liên kết thì mời sang tab
    // Công dân — nơi có màn giải thích và nút "Cho phép & liên kết" do người dân chủ động bấm.
    if (!isLinked()) {
      setNeedLink(true);
      setItems([]);
      return;
    }
    (async () => {
      try {
        const data = await openCitizen({});
        setCitizen(data.citizen);
        const tx = await fetchTransactions();
        setItems(tx.items || []);
      } catch (err) {
        setError(err.message || "Không tải được dữ liệu điểm");
        setItems([]);
      }
    })();
  }, []);

  const tiers = program?.tiers || [];
  const points = citizen?.points ?? 0;

  const Sec = ({ no, title, children }) => (
    <div className="qp-card qp-pad qp-rule">
      <div className="qp-rule__head">
        <span className="qp-rule__no">{no}</span>
        <h3 className="qp-rule__title">{title}</h3>
      </div>
      {children}
    </div>
  );

  return (
    <Page className="qp-page">
      <QpHero title="Tích điểm công dân">
        <div className="qp-points">
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span className="qp-points__lab">Tổng điểm</span>
            <b className="qp-points__val">{points}</b>
          </div>
          <span className="qp-points__tier">
            <QpTile icon="medal" tone="orange" size={32} radius={16} />
            {citizen?.tier ? citizen.tier.name : "Chưa xếp hạng"}
          </span>
        </div>
        <div className="qp-prog">
          <i style={{ width: `${Math.max(citizen ? citizen.progress : 0, 3)}%` }} />
        </div>
        <div className="qp-points__next">
          {citizen?.nextTier ? (
            <>
              Cần {citizen.pointsNeeded} điểm nữa để lên <b>{citizen.nextTier.name}</b>
            </>
          ) : citizen ? (
            "Bạn đã đạt hạng cao nhất"
          ) : (
            ""
          )}
        </div>
      </QpHero>

      <QpBody>
        <QpSegment options={TABS.map((t) => ({ value: t.key, label: t.label }))} value={tab} onChange={setTab} ariaLabel="Tích điểm" />

        {tab === "nhat-ky" && (
          <>
            {needLink && (
              <QpEmpty tile={{ icon: "user", tone: "green" }} title="Bạn chưa liên kết tài khoản Zalo" desc="Liên kết ở tab Công dân để tích điểm và xem nhật ký điểm.">
                <button type="button" className="qp-btn qp-btn--primary" style={{ marginTop: 12 }} onClick={() => navigate("/cong-dan")}>
                  Đến tab Công dân
                </button>
              </QpEmpty>
            )}
            {error && <QpEmpty tile={{ icon: "alert", tone: "orange" }} title={error} />}
            {items === null && !error && <QpLoading />}
            {items && items.length === 0 && !error && !needLink && (
              <QpEmpty tile={{ icon: "inbox", tone: "green" }} title="Chưa có hoạt động nào được ghi nhận." />
            )}
            {items && items.length > 0 && (
              <div className="qp-card qp-list">
                {items.map((t, i) => (
                  <div className="qp-row" key={`${t.createdAt}-${i}`} style={{ cursor: "default" }}>
                    <QpTile icon={t.points < 0 ? "clock" : "check"} tone={t.points < 0 ? "orange" : "green"} size={40} radius={20} />
                    <span className="qp-row__text">
                      <span className="qp-row__title">
                        {t.type === "adjust" && t.note ? t.note : TYPE_LABELS[t.type] || t.note || "Hoạt động"}
                      </span>
                      <span className="qp-row__sub">{formatDateTime(t.createdAt)}</span>
                    </span>
                    <b className={`qp-pts${t.points < 0 ? " is-neg" : ""}`}>{t.points > 0 ? `+${t.points}` : t.points}</b>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "the-le" && !program && <QpLoading />}
        {tab === "the-le" && program && (
          <>
            <Sec no="I" title="Đối tượng áp dụng">
              <p className="qp-para">{program.target}</p>
            </Sec>
            <Sec no="II" title="Cơ chế tích lũy điểm">
              <p className="qp-para">
                Khi tham gia các hoạt động trên {n.appName || "Mini App"}, công dân được cộng điểm theo các mức sau:
              </p>
              {RULE_ORDER.map((key, idx) => {
                const r = program.rules[key];
                if (!r) return null;
                return (
                  <div className="qp-rulebox" key={key}>
                    <span className="qp-rulebox__no">{idx + 1}</span>
                    <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                      <b className="qp-row__title">{r.title}</b>
                      <span className="qp-row__sub">{r.desc}</span>
                    </span>
                    <span className="qp-pill qp-pill--orange">+{r.points} điểm</span>
                  </div>
                );
              })}
            </Sec>
            <Sec no="III" title="Phân hạng Công dân số">
              <p className="qp-para">Căn cứ vào tổng điểm tích lũy, công dân được xét nâng hạng như sau:</p>
              {[...tiers].reverse().map((t, i) => (
                <div className="qp-rulebox" key={t.key}>
                  <QpTile icon={i === 0 ? "award" : i === tiers.length - 1 ? "star" : "medal"} tone={i === 0 ? "amber" : "orange"} size={36} radius={18} />
                  <b className="qp-row__title" style={{ flex: 1 }}>{t.name}</b>
                  <span className="qp-row__sub">Từ {t.min} điểm</span>
                </div>
              ))}
            </Sec>
          </>
        )}

        {tab === "quyen-loi" && !program && <QpLoading />}
        {tab === "quyen-loi" && program && (
          <div className="qp-card qp-pad qp-rule">
            <div className="qp-rule__head">
              <QpTile icon="gift" tone="green" size={40} radius={20} />
              <h3 className="qp-rule__title">Quyền lợi và hình thức ghi nhận</h3>
            </div>
            <p className="qp-para">Công dân số có thể sử dụng điểm tích lũy để:</p>
            {program.benefits.length === 0 && <p className="qp-para">Đang cập nhật.</p>}
            {program.benefits.map((b, i) => (
              <div key={i} className="qp-benefit">
                <div className="qp-benefit__t">
                  <QpIcon name="checkcircle" size={22} color={QP.deep} />
                  <span>
                    {i + 1}. {b.title}
                  </span>
                </div>
                {b.items.map((it, j) => (
                  <div className="qp-benefit__li" key={j}>
                    {it}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </QpBody>
    </Page>
  );
};

export default TichDiemPage;
