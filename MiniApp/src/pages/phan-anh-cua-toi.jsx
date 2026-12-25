import React, { useEffect, useState } from "react";
import { Page } from "zmp-ui";
import { useNavigate } from "react-router-dom";
import { getAccessToken } from "zmp-sdk/apis";
import API_BASE_URL from "../data/api-config.js";
import { useSite } from "../data/site-context.jsx";
import { QpHero, QpBody, QpSegment, QpIcon, QpButton, QpFieldIcon, QpEmpty, QpLoading, QP } from "../components/qp/qp.jsx";

// Backend nhận diện người dùng qua access token Zalo, không qua userId client
// tự khai — nên trang này luôn chỉ thấy phản ánh của chính mình.
const STATUS_CLASS = {
  received: "my-reports__badge--received",
  processing: "my-reports__badge--processing",
  answered: "my-reports__badge--answered",
};

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${formatDate(value)}`;
}

// "còn 3 ngày" / "quá hạn 2 ngày" — chỉ hiện khi chưa trả lời.
function deadlineText(deadline, status) {
  if (!deadline || status === "answered") return null;
  const days = Math.ceil((new Date(deadline) - Date.now()) / (24 * 60 * 60 * 1000));
  if (days < 0) return { text: `quá hạn ${Math.abs(days)} ngày`, late: true };
  if (days === 0) return { text: "đến hạn hôm nay", late: true };
  return { text: `còn ${days} ngày`, late: false };
}

// Icon nét theo tên lĩnh vực thật (danh mục lấy từ /api/public/categories).
function categoryIcon(name = "") {
  const v = name.toLowerCase();
  if (/giao thông|hạ tầng|đường/.test(v)) return "cone";
  if (/môi trường|rác|cây/.test(v)) return "leaf";
  if (/y tế|sức khỏe/.test(v)) return "medplus";
  if (/giáo dục|trường/.test(v)) return "learn";
  if (/an ninh|trật tự/.test(v)) return "shield";
  return "dots";
}

const MyReportsPage = () => {
  const navigate = useNavigate();
  const { names: n } = useSite();
  const [tab, setTab] = useState("mine"); // "mine" | "code"
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  // Tra cứu theo mã (mã 1022, xem Backend/src/routes/publicFeedback.js) — dành
  // cho người không mở đúng tài khoản Zalo đã gửi, không cần đăng nhập Zalo.
  const [code, setCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [codeResult, setCodeResult] = useState(null);

  const searchByCode = async () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    setCodeLoading(true);
    setCodeError("");
    setCodeResult(null);
    try {
      const res = await fetch(`${API_BASE_URL}/api/public/feedbacks/by-code/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tra cứu được phản ánh");
      setCodeResult(data.feedback);
    } catch (err) {
      setCodeError(err.message);
    } finally {
      setCodeLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const accessToken = await getAccessToken();
        const res = await fetch(`${API_BASE_URL}/api/public/feedbacks/mine`, {
          headers: { "x-zalo-access-token": accessToken },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không tải được danh sách phản ánh");
        if (!cancelled) setReports(data.feedbacks || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const renderTimeline = (timeline) => (
    <ol className="my-reports__timeline">
      {timeline.map((step) => (
        <li
          key={step.key}
          className={`my-reports__step ${step.at ? "my-reports__step--done" : ""}`}
        >
          <span className="my-reports__step-dot" />
          <div className="my-reports__step-body">
            <div className="my-reports__step-label">{step.label}</div>
            {step.at && <div className="my-reports__step-time">{formatDateTime(step.at)}</div>}
          </div>
        </li>
      ))}
    </ol>
  );

  const renderDetail = (item) => (
    <div className="my-reports__detail">
      {renderTimeline(item.timeline)}

      <div className="my-reports__block">
        <div className="my-reports__block-title">Nội dung đã gửi</div>
        <p className="my-reports__block-text">{item.content}</p>
      </div>

      {item.address && (
        <div className="my-reports__block">
          <div className="my-reports__block-title">Địa chỉ</div>
          <p className="my-reports__block-text">{item.address}</p>
        </div>
      )}

      {item.imageUrls.length > 0 && (
        <div className="my-reports__block">
          <div className="my-reports__block-title">Ảnh đính kèm</div>
          <div className="my-reports__images">
            {item.imageUrls.map((url) => (
              <img key={url} src={url} alt="Ảnh phản ánh" />
            ))}
          </div>
        </div>
      )}

      {item.response ? (
        <div className="my-reports__response">
          <div className="my-reports__response-title">
            ✅ Phản hồi của {n.office}
          </div>
          <p className="my-reports__response-text">{item.response.text}</p>
          {item.response.sentAt && (
            <div className="my-reports__response-time">
              Trả lời lúc {formatDateTime(item.response.sentAt)}
            </div>
          )}
        </div>
      ) : (
        <div className="my-reports__pending-note">
          Phản ánh đang được xem xét. Bạn sẽ nhận được phản hồi qua Zalo ngay khi có kết quả.
        </div>
      )}
    </div>
  );

  // Thanh tiến độ ngang của thẻ (theo thiết kế): bước có thời gian = đã xong (xanh),
  // bước kế tiếp khi chưa trả lời = đang xử lý (vòng cam), còn lại xám.
  const renderStepper = (item) => {
    const steps = item.timeline || [];
    if (steps.length === 0) return null;
    const doneCount = steps.filter((st) => st.at).length;
    const current = item.status === "answered" ? -1 : doneCount;
    const pct = steps.length > 1 ? (Math.max(doneCount - 1, 0) / (steps.length - 1)) * (100 - 100 / steps.length) : 0;
    return (
      <ol className="qp-steps" aria-label="Tiến độ xử lý">
        <li aria-hidden="true" className="qp-steps__track" style={{ left: `${50 / steps.length}%`, right: `${50 / steps.length}%` }} />
        <li aria-hidden="true" className="qp-steps__fill" style={{ left: `${50 / steps.length}%`, width: `${pct}%` }} />
        {steps.map((st, i) => {
          const state = st.at ? "done" : i === current ? "now" : "todo";
          return (
            <li key={st.key} className={`qp-steps__it is-${state}`}>
              <span className="qp-steps__dot">{state === "done" && <QpIcon name="check" size={14} color={QP.inkGreen} sw={3} />}</span>
              <span className="qp-steps__lb">{st.label}</span>
            </li>
          );
        })}
      </ol>
    );
  };

  const renderCard = (item, isOpen, onToggle) => {
    const dl = deadlineText(item.deadline, item.status);
    return (
      <article key={item.id} className="qp-card qp-report">
        <button type="button" className="qp-report__head" onClick={onToggle} aria-expanded={isOpen}>
          <div className="qp-report__top">
            <span className={item.code ? "qp-report__code qp-code" : "qp-report__code"}>{item.code ? `#${item.code}` : "Chờ mã 1022"}</span>
            <span className={`qp-pill ${item.status === "answered" ? "" : item.status === "processing" ? "qp-pill--orange" : ""}`}>
              <i className="qp-pill__dot" />
              {item.statusLabel}
            </span>
          </div>
          <h2 className="qp-report__title">{item.title || item.content}</h2>
          <div className="qp-report__meta">
            {item.category && (
              <span>
                <QpIcon name={categoryIcon(item.category.name)} size={16} color={QP.deep} />
                {item.category.name}
              </span>
            )}
            <span>{formatDate(item.createdAt)}</span>
            <QpIcon name="chevdown" size={18} color={QP.muted} style={{ marginLeft: "auto", transform: isOpen ? "rotate(180deg)" : "none" }} />
          </div>
          {dl && (
            <span className={`qp-pill ${dl.late ? "qp-pill--orange" : "qp-pill--gray"}`} style={{ alignSelf: "flex-start" }}>
              <QpIcon name="clock" size={14} color={dl.late ? "#A1420A" : QP.muted} sw={2.2} />
              {dl.text.charAt(0).toUpperCase() + dl.text.slice(1)}
            </span>
          )}
          {renderStepper(item)}
        </button>

        {isOpen && renderDetail(item)}
      </article>
    );
  };

  return (
    <Page className="qp-page page-my-reports">
      <QpHero png="megaphone" title="Phản ánh của tôi" desc="Theo dõi tiến độ xử lý các phản ánh bạn đã gửi." />
      <QpBody>
        <QpSegment
          options={[
            { value: "mine", label: "Của tôi" },
            { value: "code", label: "Tra cứu theo mã" },
          ]}
          value={tab}
          onChange={setTab}
          ariaLabel="Phản ánh của tôi"
        />

        {tab === "code" && (
          <>
            <div className="qp-card qp-pad" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label className="qp-label" htmlFor="lookup-code">Mã phản ánh</label>
                <QpFieldIcon icon="search">
                  <input
                    id="lookup-code"
                    type="text"
                    className="qp-input"
                    placeholder="VD: GY123456"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && searchByCode()}
                  />
                </QpFieldIcon>
              </div>
              <QpButton icon="search" onClick={searchByCode} disabled={!code.trim() || codeLoading}>
                Tra cứu
              </QpButton>
            </div>

            {codeLoading && <QpLoading text="Đang tra cứu…" />}
            {!codeLoading && codeError && <QpEmpty tile={{ icon: "alert", tone: "orange" }} title={codeError} />}
            {!codeLoading && !codeError && codeResult && renderCard(codeResult, true, () => {})}
          </>
        )}

        {tab === "mine" && (
          <>
            {loading && <QpLoading />}
            {!loading && error && <QpEmpty tile={{ icon: "alert", tone: "orange" }} title={error} />}
            {!loading && !error && reports.length === 0 && (
              <QpEmpty
                tile={{ icon: "inbox", tone: "green" }}
                title="Bạn chưa gửi phản ánh nào"
                desc="Phản ánh gửi từ mục Phản ánh sẽ hiện ở đây kèm tiến độ xử lý."
              />
            )}
            {!loading &&
              !error &&
              reports.map((item) =>
                renderCard(item, openId === item.id, () => setOpenId(openId === item.id ? null : item.id))
              )}
          </>
        )}

        <QpButton icon="plus" onClick={() => navigate("/phan-anh")} style={{ marginTop: 8 }}>
          Gửi phản ánh mới
        </QpButton>
      </QpBody>
    </Page>
  );
};

export default MyReportsPage;
