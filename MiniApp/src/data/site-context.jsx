import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { setNavigationBarTitle } from "zmp-sdk/apis";
import API_BASE_URL from "./api-config.js";
import { setAllowedDomains } from "../utils/open-external.js";

// Toàn bộ thông tin nhận diện xã (tên, tỉnh, bản đồ, nội dung trang Dịch vụ...) nằm ở
// Backend (collection SiteInfo, sửa trong AdminWeb → "Nội dung MiniApp") — MiniApp KHÔNG
// hardcode. Đổi thông tin chỉ cần cập nhật ở backend, không phải build/deploy lại app.
// Khi chưa tải xong hoặc backend chưa có dữ liệu, các chuỗi là "" và giao diện tự ẩn
// phần đó thay vì hiện tên xã sai.
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

function derive(info) {
  const b = info?.branding || {};
  const contact = info?.contact || {};
  const unit = (b.unitType || "").trim();
  const name = (b.communeName || "").trim();
  const phrase = name ? `${unit ? `${unit} ` : ""}${name}` : ""; // "xã Quế Phước"
  return {
    info: info || {},
    contact,
    guide: info?.servicesGuide || {},
    names: {
      appName: b.appName || "",
      shortName: b.shortName || "",
      communeName: name,
      phrase,
      title: cap(phrase), // "Xã Quế Phước"
      office: contact.officeName || (phrase ? `UBND ${phrase}` : ""),
      province: b.province || "",
      provinceShort: b.provinceShort || "",
      badge: b.badge || "",
      mapUrl: b.mapUrl || "",
      logoUrl: b.logoUrl || "",
      logoWidth: b.logoWidth,
      logoHeight: b.logoHeight,
      logoShape: b.logoShape || "",
    },
  };
}

const EMPTY = derive(null);
const SiteContext = createContext({ ...EMPTY, loaded: false });

export const SiteProvider = ({ children }) => {
  const [info, setInfo] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/public/site-info`)
      .then((res) => res.json())
      .then((data) => setInfo(data || {}))
      .catch(() => setInfo({}))
      .finally(() => setLoaded(true));
  }, []);

  const value = useMemo(() => {
    // Tên miền ngoài .gov.vn được phép mở (utils/open-external.js) — nạp trước khi các
    // trang con render lại với dữ liệu mới, để bộ lọc link dùng đúng danh sách.
    setAllowedDomains(info?.links?.allowedDomains);
    return { ...derive(info), loaded };
  }, [info, loaded]);

  // Tiêu đề tab/thanh tiêu đề Zalo theo tên app trong SiteInfo (app-config.json chỉ
  // là tên hiện lúc khởi động, theo tên đăng ký trên Zalo Mini App Console).
  const appName = value.names.appName;
  useEffect(() => {
    if (!appName) return;
    document.title = appName;
    try {
      setNavigationBarTitle({ title: appName })?.catch?.(() => {});
    } catch {
      // Ngoài Zalo (trình duyệt) không có thanh tiêu đề native — bỏ qua.
    }
  }, [appName]);
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
};

export const useSite = () => useContext(SiteContext);
