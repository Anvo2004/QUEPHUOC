import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Page } from "zmp-ui";
import { getUserInfo, getUserID, chooseImage, getLocation, getAccessToken, authorize } from "zmp-sdk/apis";
import API_BASE_URL from "../data/api-config.js";
import { isLinked, openCitizen } from "../data/citizen.js";
import { useSite } from "../data/site-context.jsx";
import "../css/report-form.css";
import { QpPhotoScene } from "../components/ns/ns-scenes.jsx";
import { usePermissionExplainer } from "../components/permission-explainer.jsx";

// Mã định danh Zalo của người gửi — KHÔNG cần người dùng cấp quyền (getUserInfo không kèm
// autoRequestPermission chỉ trả id, không hiện hộp xin quyền). Tên Zalo chỉ xin khi người
// dân bấm "Gửi phản ánh", có màn giải thích trước (chính sách Zalo 6.1 "Ngữ cảnh xin quyền").
async function getZaloId() {
  try {
    const { userInfo } = await getUserInfo({});
    if (userInfo?.id) return String(userInfo.id);
  } catch {
    /* thử cách khác */
  }
  try {
    const id = await getUserID({});
    return id ? String(id) : "";
  } catch {
    return "";
  }
}

const PHONE_RE = /^(0|\+84)[3-9]\d{8}$/;
const MAX_IMAGES = 5;
const MAX_CONTENT = 1000;

// Ảnh chụp điện thoại thường 4–10MB, vượt giới hạn 5MB/ảnh của Backend → nén trước
// khi gửi: cạnh dài tối đa 1920px, JPEG 0.82 (thường còn 200–600KB). Vẽ từ blob:
// URL (cùng origin) để canvas không bị "tainted". Lỗi/không nhỏ hơn thì gửi ảnh gốc.
const COMPRESS_OVER_BYTES = 1024 * 1024;
const MAX_IMAGE_SIDE = 1920;
async function toUploadBlob(previewUrl) {
  const original = await fetch(previewUrl).then((r) => r.blob());
  if (original.size <= COMPRESS_OVER_BYTES) return original;
  const objectUrl = URL.createObjectURL(original);
  try {
    const el = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = objectUrl;
    });
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(el.naturalWidth, el.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(el.naturalWidth * scale);
    canvas.height = Math.round(el.naturalHeight * scale);
    canvas.getContext("2d").drawImage(el, 0, 0, canvas.width, canvas.height);
    const out = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return out && out.size < original.size ? out : original;
  } catch {
    return original;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

// Lấy toạ độ — 2 đường, thử lần lượt:
// 1) Định vị của Zalo (zmp-sdk getLocation): chạy trong app Zalo thật, kể cả iOS/Android nơi
//    WebView KHÔNG cho navigator.geolocation. API này chỉ trả `token`; toạ độ do Backend đổi
//    qua Zalo Open API (POST /api/public/zalo-location). Cần Mini App đã được cấp quyền
//    "Vị trí" (scope.userLocation) trong Zalo Mini App Console → Quản lý quyền.
// 2) Web Geolocation chuẩn (navigator.geolocation): dự phòng cho Simulator/trình duyệt, nơi
//    getLocation() không trả token.
async function detectViaZalo() {
  try {
    await authorize({ scopes: ["scope.userLocation"] });
  } catch (err) {
    // Người dùng từ chối quyền vị trí, hoặc môi trường không hỗ trợ authorize — thử tiếp,
    // getLocation() sẽ tự báo lỗi nếu thật sự thiếu quyền.
  }
  const { token } = await getLocation();
  if (!token) throw new Error("Môi trường này không trả token vị trí");
  const accessToken = await getAccessToken();
  const res = await fetch(`${API_BASE_URL}/api/public/zalo-location`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken, token }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || typeof data.lat !== "number") throw new Error(data.error || "Không đổi được vị trí");
  return { lat: data.lat, lng: data.lng };
}

function detectViaBrowser() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Trình duyệt không hỗ trợ định vị"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error("Không lấy được vị trí")),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

async function detectLocation() {
  try {
    return await detectViaZalo();
  } catch (zaloErr) {
    try {
      return await detectViaBrowser();
    } catch (browserErr) {
      // Báo lỗi của đường Zalo (đúng ngữ cảnh khi chạy trong app) để dễ chẩn đoán.
      throw zaloErr;
    }
  }
}

// Dịch toạ độ → địa chỉ đọc được qua Backend (KHÔNG gọi Nominatim thẳng từ
// đây — WebView Zalo Mini App thật chỉ cho fetch tới domain đã khai báo,
// xem comment ở route /api/public/reverse-geocode phía Backend).
async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/public/reverse-geocode?lat=${lat}&lng=${lng}`
    );
    const data = await res.json();
    return data.address || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  } catch {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }
}

// ---------- Icon nét (SVG, không dùng emoji) ----------
const Svg = ({ size = 18, stroke = "#3E6B10", width = 2, children }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

// Icon cho lĩnh vực — chọn theo TÊN lĩnh vực thật trong database (AdminWeb → Danh mục),
// không có danh sách cứng: lĩnh vực mới thêm mà không khớp từ khoá nào dùng icon chung.
const CATEGORY_ICONS = [
  [/giao thông|hạ tầng|đường/i, <><path d="M10 3h4l4 16H6Z" /><path d="M8.2 10h7.6M7.2 14h9.6M4 21h16" /></>],
  [/môi trường|rác|cây/i, <><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z" /><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12" /></>],
  [/điện|chiếu sáng/i, <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />],
  [/an ninh|trật tự/i, <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />],
  [/y tế|sức khỏe|sức khoẻ/i, <><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M12 8v8M8 12h8" /></>],
  [/giáo dục|trường|học/i, <><path d="M22 10 12 5 2 10l10 5 10-5Z" /><path d="M6 12v5c3 2 9 2 12 0v-5" /></>],
  [/đất đai|địa chính/i, <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></>],
];
const ICON_OTHER = <><circle cx="12" cy="12" r="9" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></>;
const categoryIcon = (name = "") => (CATEGORY_ICONS.find(([re]) => re.test(name)) || [null, ICON_OTHER])[1];

// Ô chọn lĩnh vực dạng listbox: bấm để xổ danh sách ngay bên dưới (đẩy nội dung xuống,
// không nổi đè — tránh bị cắt trong khung cuộn của WebView Zalo). Mỗi lựa chọn có icon.
function CategoryListbox({ categories, loaded, value, onChange, labelId }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const selected = categories.find((cat) => cat._id === value);
  const disabled = !loaded || categories.length === 0;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`qp-rf__select${open ? " is-open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="qp-rf__select-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="qp-rf__select-ic" aria-hidden="true">
          <Svg>{selected ? categoryIcon(selected.name) : <path d="M4 6h16M4 12h16M4 18h10" />}</Svg>
        </span>
        <span className={`qp-rf__select-val${selected ? "" : " is-empty"}`}>
          {selected ? selected.name : !loaded ? "Đang tải lĩnh vực…" : "Chọn lĩnh vực phản ánh"}
        </span>
        <span className="qp-rf__select-caret" aria-hidden="true">
          <Svg stroke="#5B6B4C" width={2.4}><path d="m6 9 6 6 6-6" /></Svg>
        </span>
      </button>
      {open && (
        <div className="qp-rf__select-list" role="listbox" aria-labelledby={labelId}>
          {categories.map((cat) => {
            const on = cat._id === value;
            return (
              <button
                key={cat._id}
                type="button"
                role="option"
                aria-selected={on}
                className={`qp-rf__select-opt${on ? " is-on" : ""}`}
                onClick={() => {
                  onChange(cat._id);
                  setOpen(false);
                }}
              >
                <span className="qp-rf__select-ic" aria-hidden="true">
                  <Svg stroke={on ? "#B44A06" : "#3E6B10"}>{categoryIcon(cat.name)}</Svg>
                </span>
                <span className="qp-rf__select-name">{cat.name}</span>
                {on && (
                  <Svg stroke="#B44A06" width={2.6}><path d="m5 12 5 5 9-10" /></Svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const STEPS = ["Chủ đề", "Nội dung", "Gửi"];

const Steps = ({ current }) => (
  <ol className="qp-rf__steps" aria-label="Các bước gửi phản ánh">
    {STEPS.map((label, i) => {
      const step = i + 1;
      const state = step < current ? "is-done" : step === current ? "is-current" : "";
      return (
        <React.Fragment key={label}>
          {i > 0 && <li className="qp-rf__step-line" aria-hidden="true" />}
          <li className={`qp-rf__step ${state}`} aria-current={step === current ? "step" : undefined}>
            <span className="qp-rf__step-num">
              {step < current ? (
                <Svg size={14} stroke="#16300A" width={3}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
              ) : step}
            </span>
            {label}
          </li>
        </React.Fragment>
      );
    })}
  </ol>
);

const ReportFormPage = () => {
  const { names: n } = useSite();
  const navigate = useNavigate();
  const location = useLocation();
  const [zaloId, setZaloId] = useState("");
  const { explain, sheet: permissionSheet } = usePermissionExplainer();
  const [categories, setCategories] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [contact, setContact] = useState("");
  const [linkedPhone, setLinkedPhone] = useState(""); // SĐT của hồ sơ Công dân đã liên kết
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState(null); // { lat, lng } | null
  const [locationMode, setLocationMode] = useState(""); // "" | "auto" | "manual"
  const [locationLoading, setLocationLoading] = useState(false);
  const [images, setImages] = useState([]); // [{ previewUrl }]
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    // Chỉ lấy mã định danh (không hiện hộp xin quyền khi vừa mở trang).
    getZaloId().then(setZaloId);

    // Đã liên kết tab Công dân → điền sẵn SĐT của hồ sơ (người dân vẫn sửa được).
    if (isLinked()) {
      openCitizen({})
        .then(({ citizen }) => {
          if (citizen?.phone) {
            setLinkedPhone(citizen.phone);
            setContact((cur) => cur || citizen.phone);
          }
        })
        .catch(() => {});
    }

    // Lĩnh vực THẬT từ database (AdminWeb → Danh mục) — cũng là lĩnh vực đẩy lên 1022.
    fetch(`${API_BASE_URL}/api/public/categories`)
      .then((res) => res.json())
      .then((data) => setCategories(data.categories || []))
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoaded(true));
  }, []);

  const goBack = () => (location.key === "default" ? navigate("/") : navigate(-1));

  const handleChooseImage = async () => {
    if (images.length >= MAX_IMAGES) return;
    try {
      const { filePaths } = await chooseImage({ count: MAX_IMAGES - images.length });
      setImages((prev) => [...prev, ...filePaths.map((url) => ({ previewUrl: url }))].slice(0, MAX_IMAGES));
    } catch (err) {
      // user cancelled the picker — not an error worth surfacing
    }
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAutoLocation = async () => {
    setError("");
    const ok = await explain({
      scope: "scope.userLocation",
      title: "Cho phép lấy vị trí hiện tại",
      reason:
        "Ứng dụng cần vị trí hiện tại của bạn để ghi lại địa điểm xảy ra sự việc, giúp cán bộ xã đến đúng nơi xử lý phản ánh.",
      items: [
        { icon: "pin", tone: "leaf", label: "Vị trí (GPS)", desc: "Chỉ lấy một lần khi bạn bấm nút, không theo dõi liên tục." },
      ],
      note: "Sau khi bạn bấm Đồng ý, Zalo sẽ hỏi xác nhận. Nếu không muốn chia sẻ vị trí, bạn có thể nhập địa chỉ bằng tay.",
    });
    if (!ok) {
      setLocationMode("manual");
      return;
    }
    setLocationLoading(true);
    try {
      const { lat, lng } = await detectLocation();
      setCoords({ lat, lng });
      const addr = await reverseGeocode(lat, lng);
      setAddress(addr);
      setLocationMode("auto");
    } catch (err) {
      setLocationMode("manual");
      setError(
        "Không lấy được vị trí tự động. Hãy cho phép Zalo truy cập vị trí khi được hỏi, hoặc nhập địa chỉ tay bên dưới."
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const handleManualMode = () => {
    setLocationMode("manual");
    setCoords(null);
    setAddress("");
  };

  const clearLocation = () => {
    setLocationMode("");
    setCoords(null);
    setAddress("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const userId = zaloId || (await getZaloId());
    if (!userId) {
      setError("Không lấy được thông tin tài khoản Zalo. Vui lòng thử lại.");
      return;
    }
    if (!zaloId) setZaloId(userId);
    const trimmedContact = contact.trim();
    if (!PHONE_RE.test(trimmedContact)) {
      setError("Số điện thoại không hợp lệ.");
      return;
    }
    if (content.trim().length < 5) {
      setError("Nội dung phải có ít nhất 5 ký tự.");
      return;
    }

    // Tên người gửi: giải thích lý do trước, rồi mới để Zalo hiện hộp xin quyền. Người dân
    // từ chối thì vẫn gửi được (không kèm tên) — cán bộ liên hệ qua số điện thoại.
    let displayName = "";
    const agreed = await explain({
      scope: "scope.userInfo",
      title: "Cho phép dùng tên Zalo khi gửi phản ánh",
      reason: `${n.appName || "Ứng dụng"} cần truy cập họ và tên Zalo của bạn để hỗ trợ tiếp nhận và xử lý phản ánh: cán bộ xã biết ai là người gửi để liên hệ và phản hồi kết quả.`,
      items: [{ icon: "user", tone: "green", label: "Tên và ảnh đại diện Zalo", desc: "Gắn tên người gửi vào phản ánh này." }],
      okText: "Đồng ý và gửi",
      cancelText: "Không kèm tên",
    });
    if (agreed) {
      try {
        const { userInfo } = await getUserInfo({ autoRequestPermission: true });
        displayName = userInfo?.name || "";
      } catch {
        /* người dân từ chối trên hộp của Zalo — vẫn gửi, không kèm tên */
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("userId", userId);
      formData.append("displayName", displayName);
      formData.append("contact", trimmedContact);
      if (title.trim()) formData.append("title", title.trim());
      formData.append("content", content.trim());
      if (categoryId) formData.append("categoryId", categoryId);
      if (address.trim()) formData.append("address", address.trim());
      if (coords) {
        formData.append("lat", coords.lat);
        formData.append("lng", coords.lng);
      }

      for (const img of images) {
        const blob = await toUploadBlob(img.previewUrl);
        formData.append("images", blob, "photo.jpg");
      }

      const res = await fetch(`${API_BASE_URL}/api/public/feedbacks`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gửi phản ánh thất bại");

      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCategoryId("");
    setContact(linkedPhone);
    setTitle("");
    setContent("");
    setAddress("");
    setCoords(null);
    setLocationMode("");
    setImages([]);
    setError("");
    setSubmitted(false);
  };

  // Bước hiện tại: 1 chưa chọn lĩnh vực · 2 đang nhập nội dung · 3 đủ thông tin, sẵn sàng gửi.
  const contentReady = PHONE_RE.test(contact.trim()) && content.trim().length >= 5;
  const currentStep = submitted ? 4 : !categoryId ? 1 : contentReady ? 3 : 2;

  const head = (
    <header className="qp-rf__head">
      <QpPhotoScene start={0} edgeFill="#FFFFFF" />
      <div className="qp-rf__bar">
        <button type="button" className="qp-rf__back" aria-label="Quay lại" onClick={goBack}>
          <Svg size={22} stroke="#FFFFFF" width={2.4}><path d="M15 18l-6-6 6-6" /></Svg>
        </button>
        <div className="qp-rf__brand">
          <span className="qp-rf__eyebrow">Công dân số</span>
          <span className="qp-rf__app">{n.appName || n.title}</span>
        </div>
        <button type="button" className="qp-rf__sent" onClick={() => navigate("/phan-anh-cua-toi")}>
          <Svg stroke="#FFFFFF" width={2.2}><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 8h6M9 12h6M9 16h3" /></Svg>
          Đã gửi
        </button>
      </div>
      <div>
        <h1 className="qp-rf__title">Phản ánh – Kiến nghị</h1>
        <p className="qp-rf__sub">Gửi ý kiến tới chính quyền xã nhanh chóng.</p>
      </div>
      <Steps current={currentStep} />
    </header>
  );

  if (submitted) {
    const selectedCategory = categories.find((cat) => cat._id === categoryId);
    return (
      <Page className="qp-rf">
        {head}
        <div className="qp-rf__body">
          <div className="qp-rf__done">
            <span className="qp-rf__done-mark">
              <Svg size={34} stroke="#16300A" width={2.6}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
            </span>
            <h2 className="qp-rf__done-title">Đã tiếp nhận phản ánh</h2>
            <p className="qp-rf__done-desc">
              Mã tra cứu do hệ thống 1022 cấp sẽ được nhắn cho bạn qua Zalo ngay khi tiếp nhận, cùng
              phản hồi của {n.office}.
            </p>
          </div>

          <div className="qp-rf__card">
            <div className="qp-rf__row">
              <span className="qp-rf__row-label">Mã phản ánh</span>
              <span className="qp-rf__row-value qp-rf__row-value--pending">Sẽ gửi qua Zalo</span>
            </div>
            <div className="qp-rf__row">
              <span className="qp-rf__row-label">Liên hệ</span>
              <span className="qp-rf__row-value">{contact}</span>
            </div>
            {selectedCategory && (
              <div className="qp-rf__row">
                <span className="qp-rf__row-label">Lĩnh vực</span>
                <span className="qp-rf__row-value">{selectedCategory.name}</span>
              </div>
            )}
            <div className="qp-rf__row qp-rf__row--block">
              <span className="qp-rf__row-label">Nội dung</span>
              <span className="qp-rf__row-value">{content}</span>
            </div>
            {address && (
              <div className="qp-rf__row qp-rf__row--block">
                <span className="qp-rf__row-label">Địa điểm</span>
                <span className="qp-rf__row-value">{address}</span>
              </div>
            )}
            {images.length > 0 && (
              <div className="qp-rf__row">
                <span className="qp-rf__row-label">Hình ảnh</span>
                <span className="qp-rf__row-value">{images.length} ảnh đính kèm</span>
              </div>
            )}
          </div>

          <div className="qp-rf__submit-wrap">
            <button type="button" className="qp-rf__submit" onClick={() => navigate("/phan-anh-cua-toi")}>
              Theo dõi phản ánh của tôi
              <Svg size={20} stroke="#FFFFFF" width={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
            </button>
            <button type="button" className="qp-rf__btn-ghost" onClick={resetForm}>
              Gửi phản ánh khác
            </button>
          </div>
        </div>
        {permissionSheet}
      </Page>
    );
  }

  return (
    <Page className="qp-rf">
      {head}
      <form className="qp-rf__body" onSubmit={handleSubmit} noValidate>
        <section className="qp-rf__section">
          <h2 className="qp-rf__h2" id="qp-cat-label">Lĩnh vực phản ánh</h2>
          <CategoryListbox
            categories={categories}
            loaded={categoriesLoaded}
            value={categoryId}
            onChange={setCategoryId}
            labelId="qp-cat-label"
          />
          {categoriesLoaded && categories.length === 0 && (
            <span className="qp-rf__chips-empty">Chưa tải được danh sách lĩnh vực — bạn vẫn gửi được phản ánh.</span>
          )}
        </section>

        <section className="qp-rf__section" style={{ gap: 14 }}>
          <h2 className="qp-rf__h2">Thông tin phản ánh</h2>

          <div className="qp-rf__field">
            <label htmlFor="qp-phone" className="qp-rf__label">
              Số điện thoại liên hệ <span className="qp-rf__req">*</span>
            </label>
            <div className="qp-rf__control">
              <span className="qp-rf__icon" aria-hidden="true">
                <Svg><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M11 18h2" /></Svg>
              </span>
              <input
                id="qp-phone"
                className="qp-rf__input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Nhập số điện thoại"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>
            {linkedPhone && contact === linkedPhone && (
              <span className="qp-rf__hint">Lấy từ tài khoản đã liên kết — bạn có thể sửa nếu cần</span>
            )}
          </div>

          <div className="qp-rf__field">
            <label htmlFor="qp-title" className="qp-rf__label">
              Tiêu đề <span className="qp-rf__opt">(không bắt buộc)</span>
            </label>
            <div className="qp-rf__control">
              <span className="qp-rf__icon" aria-hidden="true">
                <Svg><path d="M4 7V5h16v2M9 19h6M12 5v14" /></Svg>
              </span>
              <input
                id="qp-title"
                className="qp-rf__input"
                type="text"
                placeholder="VD: Đèn đường bị hỏng tại thôn…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
              />
            </div>
          </div>

          <div className="qp-rf__field">
            <label htmlFor="qp-desc" className="qp-rf__label">
              Nội dung phản ánh <span className="qp-rf__req">*</span>
            </label>
            <div className="qp-rf__control qp-rf__control--area">
              <span className="qp-rf__icon" aria-hidden="true">
                <Svg><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" /><path d="M8 8h8M8 12h5" /></Svg>
              </span>
              <textarea
                id="qp-desc"
                className="qp-rf__textarea"
                placeholder="Mô tả rõ sự việc: ở đâu, khi nào, ảnh hưởng thế nào…"
                value={content}
                onChange={(e) => setContent(e.target.value.slice(0, MAX_CONTENT))}
                maxLength={MAX_CONTENT}
                required
              />
            </div>
            <span className="qp-rf__chars">{content.length}/{MAX_CONTENT} ký tự</span>
          </div>
        </section>

        <section className="qp-rf__section">
          <h2 className="qp-rf__h2">
            Địa điểm <span className="qp-rf__opt">(không bắt buộc)</span>
          </h2>
          <div className="qp-rf__place">
            <div className="qp-rf__place-row">
              <span className="qp-rf__place-pin" aria-hidden="true">
                <Svg size={22} stroke="#16300A" width={2.2}>
                  <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" />
                </Svg>
              </span>
              <div className="qp-rf__place-text">
                <span className="qp-rf__place-title">
                  {locationLoading
                    ? "Đang lấy vị trí…"
                    : locationMode === "auto"
                    ? "Đã lấy vị trí hiện tại"
                    : locationMode === "manual"
                    ? "Nhập địa chỉ"
                    : "Chưa chọn vị trí"}
                </span>
                <span className="qp-rf__place-desc">Giúp cán bộ đến đúng nơi cần xử lý</span>
              </div>
            </div>

            {locationMode === "" ? (
              <div className="qp-rf__place-btns">
                <button
                  type="button"
                  className="qp-rf__place-btn qp-rf__place-btn--auto"
                  onClick={handleAutoLocation}
                  disabled={locationLoading}
                >
                  <Svg stroke="#B44A06" width={2.2}><path d="M3 11 22 2l-9 19-2-8Z" /></Svg>
                  {locationLoading ? "Đang định vị…" : "Định vị tự động"}
                </button>
                <button type="button" className="qp-rf__place-btn" onClick={handleManualMode}>
                  <Svg width={2.2}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Svg>
                  Nhập địa chỉ
                </button>
              </div>
            ) : (
              <>
                <label htmlFor="qp-address" className="qp-rf__label">Địa chỉ</label>
                <textarea
                  id="qp-address"
                  className="qp-rf__place-input"
                  rows={2}
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setLocationMode("manual");
                  }}
                  placeholder={`Số nhà, thôn${n.phrase ? `, ${n.phrase}` : ""}…`}
                />
                <div className="qp-rf__place-meta">
                  <span>{coords ? `GPS: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : ""}</span>
                  <button type="button" className="qp-rf__link" onClick={clearLocation}>
                    Xoá địa điểm
                  </button>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="qp-rf__section">
          <div className="qp-rf__h2-row">
            <h2 className="qp-rf__h2">Hình ảnh đính kèm</h2>
            <span className="qp-rf__count">{images.length} / {MAX_IMAGES}</span>
          </div>
          <div className="qp-rf__grid">
            {images.map((img, index) => (
              <div key={img.previewUrl} className="qp-rf__tile">
                <img src={img.previewUrl} alt={`Ảnh đính kèm ${index + 1}`} />
                <button
                  type="button"
                  className="qp-rf__tile-x"
                  aria-label={`Xoá ảnh ${index + 1}`}
                  onClick={() => removeImage(index)}
                >
                  <Svg size={14} stroke="#FFFFFF" width={2.6}><path d="M6 6l12 12M18 6 6 18" /></Svg>
                </button>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <button type="button" className="qp-rf__add" aria-label="Thêm ảnh" onClick={handleChooseImage}>
                <Svg size={22} stroke="#B44A06" width={2.2}>
                  <path d="M13.5 4h-3L8 7H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" /><circle cx="12" cy="13" r="3" /><path d="M19 2v6M16 5h6" />
                </Svg>
                Thêm
              </button>
            )}
            {Array.from({ length: Math.max(0, MAX_IMAGES - images.length - 1) }).map((_, i) => (
              <span key={`slot-${i}`} className="qp-rf__slot" aria-hidden="true">
                <Svg size={20} stroke="#B9D78A"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></Svg>
              </span>
            ))}
          </div>
          <span className="qp-rf__note">Chụp trực tiếp hoặc chọn từ thư viện ảnh.</span>
        </section>

        {error && <div className="qp-rf__error" role="alert">{error}</div>}

        <div className="qp-rf__submit-wrap">
          <button type="submit" className="qp-rf__submit" disabled={submitting}>
            {submitting ? "Đang gửi…" : "Gửi phản ánh"}
            {!submitting && (
              <Svg size={20} stroke="#FFFFFF" width={2.4}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
            )}
          </button>
          <span className="qp-rf__secure">
            <Svg size={14} stroke="#5B6B4C" width={2.2}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></Svg>
            Thông tin cá nhân được bảo mật
          </span>
        </div>
      </form>
      {permissionSheet}
    </Page>
  );
};

export default ReportFormPage;
