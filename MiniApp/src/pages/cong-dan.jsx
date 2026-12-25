import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Page, Sheet } from "zmp-ui";
import {
  getUserInfo,
  getPhoneNumber,
  followOA,
  unfollowOA,
  openShareSheet,
  createShortcut,
} from "zmp-sdk/apis";
import API_BASE_URL from "../data/api-config.js";
import SiteLogo from "../components/site-logo.jsx";
import { useSite } from "../data/site-context.jsx";
import { QpButton, QpIcon, QpLoading, QpTile, QP } from "../components/qp/qp.jsx";
import Icon3D from "../components/st/icon3d.jsx";
import { StHero, StHeroText, StRow, StArrow } from "../components/st/st-ui.jsx";
import { css } from "../components/ns/ns-util.js";
import {
  clearPendingReferral,
  fetchProgram,
  fetchVillages,
  isLinked,
  markLinked,
  markPhoneAsked,
  openCitizen,
  pendingReferral,
  resetPhoneAsked,
  sendPhoneToken,
  submitReferral,
  updateProfile,
  wasPhoneAsked,
} from "../data/citizen.js";

const FOLLOWED_KEY = "quephuoc_oa_followed";
const setLocal = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* WebView có thể chặn localStorage — bỏ qua */
  }
};

const CitizenPage = () => {
  const navigate = useNavigate();
  const { names: n } = useSite();
  const [citizen, setCitizen] = useState(null);
  const [linked, setLinked] = useState(isLinked());
  const [program, setProgram] = useState(null);
  const [oaId, setOaId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const [villageSheet, setVillageSheet] = useState(false);
  const [villages, setVillages] = useState(null);
  const [referralSheet, setReferralSheet] = useState(false);
  const [referralInput, setReferralInput] = useState("");
  const [referralError, setReferralError] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  // Lấy tên/ảnh Zalo → tự đăng ký (lần đầu +điểm) → trả hồ sơ công dân.
  // ask=true: chỉ khi người dân CHỦ ĐỘNG bấm "Cho phép & liên kết"/"Liên kết lại" (màn giải
  // thích ở bên dưới) mới để Zalo hiện hộp xin quyền. Mở tab (ask=false) thì không xin quyền
  // — chính sách Zalo 6.1 "Ngữ cảnh xin quyền"; hồ sơ giữ tên/ảnh đã lưu.
  const load = useCallback(async (ask = false) => {
    setError("");
    try {
      let profile = {};
      if (ask) {
        const { userInfo } = await getUserInfo({ autoRequestPermission: true });
        profile = {
          displayName: userInfo?.name || "",
          avatar: userInfo?.avatar || "",
          followedOA: Boolean(userInfo?.followedOA),
        };
      }
      const data = await openCitizen({ ...profile, referralCode: pendingReferral() });
      clearPendingReferral();
      setCitizen(data.citizen);
      return data.citizen;
    } catch (err) {
      setError(err.message || "Không tải được thông tin công dân");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // SĐT: xin tự động một lần sau khi đăng ký; người dùng từ chối thì không hỏi lại
  // cho tới khi bấm "Liên kết lại".
  const askPhone = useCallback(async (force = false) => {
    if (!force && wasPhoneAsked()) return;
    markPhoneAsked();
    try {
      const { token } = await getPhoneNumber();
      if (!token) return;
      const data = await sendPhoneToken(token);
      setCitizen(data.citizen);
    } catch {
      /* từ chối hoặc chưa được cấp quyền — bỏ qua, không chặn dùng app */
    }
  }, []);

  useEffect(() => {
    (async () => {
      fetchProgram()
        .then((d) => {
          setProgram(d.program);
          setOaId(d.oaId || "");
        })
        .catch(() => {});
      if (!isLinked()) {
        setLoading(false); // lần đầu: chờ người dùng bấm "Cho phép & liên kết"
        return;
      }
      // Không tự hỏi số điện thoại khi mở tab — người dân bấm "Liên kết lại" nếu muốn bổ sung.
      await load(false);
    })();
  }, [load, askPhone]);

  // Lần đầu vào tab Công dân: xin phép MỘT lần (tên, ảnh, số điện thoại), đăng ký
  // tài khoản (+điểm), rồi mời chọn thôn/tổ để hồ sơ đầy đủ.
  const link = async () => {
    setBusy(true);
    setLoading(true);
    resetPhoneAsked();
    const c = await load(true);
    if (c) {
      await askPhone(true);
      markLinked();
      setLinked(true);
      notify("Đã liên kết tài khoản Zalo");
      if (!c.village) setTimeout(() => openVillages(), 400);
    }
    setBusy(false);
  };

  const relink = async () => {
    setBusy(true);
    resetPhoneAsked();
    const c = await load(true);
    if (c) await askPhone(true);
    setBusy(false);
    if (c) notify("Đã liên kết lại thông tin Zalo");
  };

  const openVillages = async () => {
    setVillageSheet(true);
    if (villages === null) {
      try {
        setVillages(await fetchVillages());
      } catch {
        setVillages([]);
      }
    }
  };

  const chooseVillage = async (v) => {
    setBusy(true);
    try {
      const data = await updateProfile({ villageId: v._id });
      setCitizen(data.citizen);
      setVillageSheet(false);
      notify(`Đã chọn ${v.ten}`);
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleFollow = async () => {
    if (!oaId) return;
    try {
      if (citizen.followedOA) {
        await unfollowOA({ id: oaId });
        setLocal(FOLLOWED_KEY, null);
        const data = await updateProfile({ followedOA: false });
        setCitizen(data.citizen);
      } else {
        await followOA({ id: oaId });
        setLocal(FOLLOWED_KEY, "1");
        const data = await updateProfile({ followedOA: true });
        setCitizen(data.citizen);
        notify("Đã quan tâm Zalo OA");
      }
    } catch {
      /* người dùng huỷ trong hộp thoại của Zalo */
    }
  };

  const share = async () => {
    try {
      await openShareSheet({
        type: "zmp_deep_link",
        data: {
          title: n.appName,
          description: `Ứng dụng của ${n.office}. Nhập mã giới thiệu ${citizen.referralCode} để nhận điểm thưởng.`,
          thumbnail: n.logoUrl || `${API_BASE_URL}/brand/logo-quephuoc.png`,
          path: `/?ref=${citizen.referralCode}`,
        },
      });
    } catch {
      /* đóng cửa sổ chia sẻ */
    }
  };

  const pin = async () => {
    try {
      await createShortcut();
    } catch {
      notify("Thiết bị chưa hỗ trợ ghim ứng dụng");
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(citizen.referralCode);
      notify("Đã sao chép mã giới thiệu");
    } catch {
      notify("Giữ vào mã để sao chép");
    }
  };

  const redeem = async () => {
    setReferralError("");
    setBusy(true);
    try {
      const data = await submitReferral(referralInput);
      setCitizen(data.citizen);
      setReferralSheet(false);
      setReferralInput("");
      notify(data.points ? `Nhập mã thành công, +${data.points} điểm` : "Nhập mã thành công");
    } catch (err) {
      setReferralError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const referrerPoints = program?.rules?.referrer?.points ?? 2;

  const hero = (sub) => (
    <StHero start={2} minHeight={230} dots={70}>
      <div className="st-hero__pad">
        <StHeroText eyebrow={n.appName} title="Cá nhân" desc={sub} />
      </div>
    </StHero>
  );

  if (loading) {
    return (
      <Page className="qp-page st-page">
        {hero("Quản lý thông tin và điểm thưởng")}
        <main className="st-main st-main--tight">
          <div className="st-lift st-lift--40">
            <QpLoading text="Đang tải thông tin…" />
          </div>
        </main>
      </Page>
    );
  }

  // ---- Chưa liên kết: màn xin phép
  if (!citizen) {
    const perms = [
      ["citizen", "Tên và ảnh đại diện Zalo", "Hiển thị trong hồ sơ công dân của bạn."],
      ["contact", "Số điện thoại", "Để cán bộ liên hệ khi xử lý phản ánh và xác minh tài khoản tích điểm."],
      ["map", "Thôn/Tổ bạn sinh sống", "Bạn sẽ chọn ngay sau khi liên kết."],
    ];
    return (
      <Page className="qp-page st-page">
        {hero("Liên kết tài khoản Zalo để tích điểm")}
        <main className="st-main st-main--tight">
          <section className="st-card st-link-card st-lift st-lift--40">
            <div className="st-link-card__head">
              <SiteLogo variant="card" />
              <div className="st-link-card__text">
                <h2 className="st-link-card__t">Liên kết tài khoản Zalo</h2>
                <span className="st-row__s">{n.appName} cần bạn cho phép:</span>
              </div>
            </div>
            <ul className="st-perms">
              {perms.map(([icon, title, desc]) => (
                <li key={icon}>
                  <Icon3D name={icon} size={48} />
                  <span className="st-perms__text">
                    <span className="st-row__t">{title}</span>
                    <span className="st-row__s">{desc}</span>
                  </span>
                </li>
              ))}
            </ul>
            {error && <p className="ns-error">{error}</p>}
            <button type="button" className="st-btn st-btn--lg" onClick={link} disabled={busy}>
              Cho phép &amp; liên kết
              <StArrow />
            </button>
            <p className="st-note">
              Thông tin chỉ dùng cho dịch vụ của {n.office}. Bạn có thể từ chối cấp số điện thoại và vẫn sử
              dụng ứng dụng. Liên kết lần đầu nhận +{program?.rules?.register?.points ?? 5} điểm.
            </p>
          </section>
        </main>
      </Page>
    );
  }

  // ---- Đã liên kết: hồ sơ công dân
  return (
    <Page className="qp-page st-page">
      {hero("Quản lý thông tin và điểm thưởng")}
      <main className="st-main st-main--tight">
        <div className="st-card qp-profile st-lift st-lift--40">
          <div className="qp-profile__head qp-profile__head--line">
            <span className="qp-avatar">
              {citizen.avatar ? <img src={citizen.avatar} alt="" /> : <QpIcon name="user" size={30} color={QP.deep} />}
            </span>
            <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
              <b className="qp-profile__name">{citizen.displayName || "Công dân"}</b>
              <span className="qp-profile__meta">ID Zalo: {citizen.zaloUserId}</span>
              <span className="qp-profile__meta">SĐT: {citizen.phone || "Chưa liên kết"}</span>
            </span>
          </div>
          <button type="button" className="qp-pbtn qp-pbtn--orange" onClick={() => navigate("/tich-diem")}>
            <QpTile icon="medal" tone="orange" size={32} radius={10} />
            <span className="qp-pbtn__t">
              {citizen.tier ? citizen.tier.name : "Chưa xếp hạng"}
              {citizen.points != null && <span className="qp-pbtn__s"> · {citizen.points} điểm</span>}
            </span>
            <QpIcon name="chevron" size={18} color={QP.orangeText} sw={2.4} />
          </button>
          <button type="button" className="qp-pbtn" onClick={openVillages}>
            <QpTile icon="pin" tone="orange" size={32} radius={10} />
            <span className="qp-pbtn__t">{citizen.village ? citizen.village.name : "Chọn thôn/tổ"}</span>
            <QpIcon name="chevdown" size={18} color={QP.deep2} sw={2.4} />
          </button>
        </div>

        {oaId && (
          <div className="qp-oabar">
            <Icon3D name="zalo" size={44} />
            <span className="qp-oabar__t">
              {citizen.followedOA ? "Đã quan tâm" : "Chưa quan tâm"} Zalo OA {n.office}
            </span>
            <button type="button" className={`qp-oabar__btn${citizen.followedOA ? "" : " is-cta"}`} onClick={toggleFollow}>
              {citizen.followedOA ? "Bỏ quan tâm" : "Quan tâm"}
            </button>
          </div>
        )}

        <div className="st-card qp-pad qp-refcode">
          <span className="qp-refcode__lab">Mã giới thiệu của tôi</span>
          <div className="qp-refcode__row">
            <b className="qp-refcode__code">{citizen.referralCode}</b>
            <button type="button" className="qp-refcode__copy" onClick={copyCode}>
              <QpIcon name="copy" size={18} color={QP.deep2} />
              Sao chép
            </button>
          </div>
          <span className="qp-row__sub">Mời người thân dùng {n.appName} để cùng nhận điểm thưởng.</span>
        </div>

        <div className="st-card st-list">
          <StRow
            iconNode={<QpTile icon="share" tone="orange" size={48} />}
            title="Chia sẻ Mini App"
            sub="Mời người thân cùng sử dụng"
            onClick={share}
            right={<span className="st-badge st-badge--o">+{referrerPoints} điểm</span>}
          />
          <StRow
            iconNode={<QpTile icon="userplus" tone="green" size={48} />}
            title="Nhập mã giới thiệu ứng dụng"
            sub={citizen.referredBy ? "Bạn đã nhập mã giới thiệu" : null}
            onClick={() => {
              setReferralError("");
              setReferralSheet(true);
            }}
          />
          <StRow icon="myreport" title="Phản ánh của bạn" onClick={() => navigate("/phan-anh-cua-toi")} />
          <StRow
            iconNode={<QpTile icon="pushpin" tone="green" size={48} />}
            title="Ghim ứng dụng ra màn hình"
            sub="Thêm lối tắt vào màn hình chính"
            onClick={pin}
          />
          <StRow icon="guide" title="Giới thiệu chung" onClick={() => navigate("/tich-diem", { state: { tab: "the-le" } })} />
        </div>

        <QpButton variant="ghost" icon="refresh" onClick={relink} disabled={busy}>
          Liên kết lại
        </QpButton>
      </main>

      {toast && <div className="ns-toast">{toast}</div>}

      <Sheet visible={villageSheet} onClose={() => setVillageSheet(false)} autoHeight swipeToClose>
        <div className="ns-sheet">
          <div className="ns-sheet__title">Chọn Thôn/Tổ</div>
          <p className="ns-sheet__desc">Chọn nơi bạn sinh sống để nhận thông báo đúng khu vực.</p>
          {villages === null && <div className="ns-sheet__empty">Đang tải…</div>}
          {villages && villages.length === 0 && <div className="ns-sheet__empty">Danh sách thôn đang được cập nhật.</div>}
          <div className="ns-sheet__list">
            {(villages || []).map((v) => (
              <button
                key={v._id}
                type="button"
                className={`ns-opt ${citizen.village?.id === v._id ? "ns-on" : ""}`}
                onClick={() => chooseVillage(v)}
                disabled={busy}
              >
                <span>{v.ten}</span>
                {citizen.village?.id === v._id && (
                  <QpIcon name="check" size={20} color={QP.deep} sw={2.6} />
                )}
              </button>
            ))}
          </div>
        </div>
      </Sheet>

      <Sheet visible={referralSheet} onClose={() => setReferralSheet(false)} autoHeight swipeToClose>
        <div className="ns-sheet">
          <div style={css("display:flex;align-items:center;gap:12px")}>
            <QpTile icon="userplus" tone="green" size={44} />
            <h2 style={css("margin:0;font-size:16px;font-weight:700;line-height:1.3")}>Nhập mã giới thiệu</h2>
          </div>
          <p className="ns-sheet__desc">Nhập mã của người đã mời bạn để cả hai cùng nhận điểm thưởng.</p>
          {citizen.referredBy ? (
            <div className="ns-sheet__empty">Bạn đã nhập mã giới thiệu trước đó.</div>
          ) : (
            <>
              <input
                className="ns-inp"
                value={referralInput}
                maxLength={6}
                placeholder="Ví dụ: ABC123"
                aria-label="Mã giới thiệu"
                onChange={(e) => setReferralInput(e.target.value.toUpperCase())}
              />
              {referralError && <div className="ns-error">{referralError}</div>}
              <div className="ns-sheet__actions">
                <button type="button" className="ns-bt o" style={css("flex:1")} onClick={() => setReferralSheet(false)}>
                  Hủy
                </button>
                <button
                  type="button"
                  className="ns-bt p"
                  style={css("flex:1")}
                  onClick={redeem}
                  disabled={busy || referralInput.trim().length !== 6}
                >
                  Xác nhận
                </button>
              </div>
            </>
          )}
        </div>
      </Sheet>
    </Page>
  );
};

export default CitizenPage;
