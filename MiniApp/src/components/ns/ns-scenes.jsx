import React, { useEffect, useState } from "react";
import photo1 from "../../static/hero/que-phuoc-1.jpg";
import photo2 from "../../static/hero/que-phuoc-2.jpg";
import photo3 from "../../static/hero/que-phuoc-3.jpg";
import photo4 from "../../static/hero/que-phuoc-4.jpg";
import photo5 from "../../static/hero/que-phuoc-5.jpg";
import { useSite } from "../../data/site-context.jsx";

// Nền hero = ảnh phong cảnh thật của xã Quế Phước (sông Thu Bồn, núi rừng,
// khu dân cư — nguồn: docs/Images), chạy trình chiếu mờ dần + phóng chậm.
// Lớp phủ xanh phía trên giữ chữ trắng dễ đọc; mép dưới là đường cong màu nền
// trang (#F6F9F0, nền .qp-page) như bản thiết kế cũ. CSS: .ns-photo* trong ns.css.
// Đổi ảnh KHÔNG cần build lại: AdminWeb → Nội dung MiniApp → "Ảnh đầu trang chạy luân
// phiên" (SiteInfo.branding.heroImages). PHOTOS dưới đây chỉ là ảnh mặc định khi backend để trống.
export const PHOTOS = [photo1, photo3, photo4, photo2, photo5];
const INTERVAL_MS = 5000; // mỗi ảnh 5 giây (AdminWeb → "Ảnh banner Trang chủ" ghi đúng con số này)

function usePhotos() {
  const list = useSite().info.branding?.heroImages;
  const urls = Array.isArray(list) ? list.map((u) => String(u || "").trim()).filter(Boolean) : [];
  return urls.length ? urls : PHOTOS;
}

// Trình chiếu dùng chung: chỉ số ảnh đang hiện, chạy lại khi danh sách ảnh đổi (tải xong backend).
// Dùng cả ở phần đầu giao diện Sơn thủy (components/st/st-ui.jsx → StHero).
export function useSlideshow(start) {
  const photos = usePhotos();
  const [active, setActive] = useState(start % photos.length);
  useEffect(() => {
    setActive((i) => i % photos.length);
    const t = setInterval(() => setActive((i) => (i + 1) % photos.length), INTERVAL_MS);
    return () => clearInterval(t);
  }, [photos.length]);
  return [photos, active % photos.length];
}

const PhotoScene = ({ start = 0, edge = 22 }) => {
  const [photos, active] = useSlideshow(start);

  return (
    <div className="ns-photo" aria-hidden="true">
      {photos.map((src, i) => (
        <div
          key={src}
          className={`ns-photo__img${i === active ? " is-on" : ""}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="ns-photo__shade" />
      <svg className="ns-photo__edge" viewBox="0 0 430 24" preserveAspectRatio="none" style={{ height: edge }}>
        <path d="M0 14 Q110 2 220 10 T430 6 V24 H0Z" fill="#F6F9F0" />
      </svg>
    </div>
  );
};

// Trang chủ: trình chiếu bắt đầu từ ảnh 1.
export const HeroScene = () => <PhotoScene start={0} edge={24} />;

// Trang Dịch vụ / Liên hệ / Công dân: hero thấp hơn, bắt đầu ảnh khác cho đỡ lặp.
export const HeroSceneSmall = () => <PhotoScene start={1} edge={16} />;

// Phần đầu các trang bộ giao diện mới (QpHero, trang Phản ánh): ảnh xã hiện rõ như trang
// chủ — lớp phủ xanh đậm nhẹ ở trên cho chữ trắng dễ đọc, nhạt dần xuống dưới; mép cong
// đáy cùng màu thân trang (edgeFill). KHÔNG phủ xanh lá / viền đồi đè lên ảnh (xã yêu cầu
// 2026-12-21). CSS: .qp-photo* trong qp.css.
export const QpPhotoScene = ({ start = 0, edge = 18, edgeFill = "#F6F9F0" }) => {
  const [photos, active] = useSlideshow(start);

  return (
    <div className="qp-photo" aria-hidden="true">
      {photos.map((src, i) => (
        <div
          key={src}
          className={`qp-photo__img${i === active ? " is-on" : ""}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="qp-photo__shade" />
      <svg className="qp-photo__edge" viewBox="0 0 430 24" preserveAspectRatio="none" style={{ height: edge }}>
        <path d="M0 14 Q110 2 220 10 T430 6 V24 H0Z" fill={edgeFill} />
      </svg>
    </div>
  );
};
