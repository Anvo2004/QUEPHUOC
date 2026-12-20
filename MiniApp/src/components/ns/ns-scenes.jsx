import React, { useEffect, useState } from "react";
import photo1 from "../../static/hero/que-phuoc-1.jpg";
import photo2 from "../../static/hero/que-phuoc-2.jpg";
import photo3 from "../../static/hero/que-phuoc-3.jpg";
import photo4 from "../../static/hero/que-phuoc-4.jpg";
import photo5 from "../../static/hero/que-phuoc-5.jpg";

// Nền hero = ảnh phong cảnh thật của xã Quế Phước (sông Thu Bồn, núi rừng,
// khu dân cư — nguồn: docs/Images), chạy trình chiếu mờ dần + phóng chậm.
// Lớp phủ xanh phía trên giữ chữ trắng dễ đọc; mép dưới là đường cong màu nền
// trang (#EEF4FA) như bản thiết kế cũ. CSS: .ns-photo* trong ns.css.
// Thêm/bớt ảnh: chép vào src/static/hero/ rồi sửa mảng PHOTOS.
export const PHOTOS = [photo1, photo3, photo4, photo2, photo5];
const INTERVAL_MS = 5500;

const PhotoScene = ({ start = 0, edge = 22 }) => {
  const [active, setActive] = useState(start % PHOTOS.length);

  useEffect(() => {
    const t = setInterval(() => setActive((i) => (i + 1) % PHOTOS.length), INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="ns-photo" aria-hidden="true">
      {PHOTOS.map((src, i) => (
        <div
          key={src}
          className={`ns-photo__img${i === active ? " is-on" : ""}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="ns-photo__shade" />
      <svg className="ns-photo__edge" viewBox="0 0 430 24" preserveAspectRatio="none" style={{ height: edge }}>
        <path d="M0 14 Q110 2 220 10 T430 6 V24 H0Z" fill="#EEF4FA" />
      </svg>
    </div>
  );
};

// Trang chủ: trình chiếu bắt đầu từ ảnh 1.
export const HeroScene = () => <PhotoScene start={0} edge={24} />;

// Trang Dịch vụ / Liên hệ / Công dân: hero thấp hơn, bắt đầu ảnh khác cho đỡ lặp.
export const HeroSceneSmall = () => <PhotoScene start={1} edge={16} />;

// Bộ giao diện "Quế Phước Số – Giao diện mới": cùng trình chiếu ảnh xã, phủ lớp xanh
// lá #8CC63F đậm ở trên (chữ xanh đậm vẫn đọc rõ) nhạt dần xuống dưới để thấy ảnh.
// Không có mép cong — viền núi + thân trang bo góc của .qp-hero lo phần đó. CSS: qp.css.
export const QpPhotoScene = ({ start = 0 }) => {
  const [active, setActive] = useState(start % PHOTOS.length);

  useEffect(() => {
    const t = setInterval(() => setActive((i) => (i + 1) % PHOTOS.length), INTERVAL_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="qp-photo" aria-hidden="true">
      {PHOTOS.map((src, i) => (
        <div
          key={src}
          className={`qp-photo__img${i === active ? " is-on" : ""}`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
      <div className="qp-photo__shade" />
    </div>
  );
};
