# Checklist chuẩn bị trước khi chạy thật (Quế Phước)

Dự án được dựng từ MINIAPP_NONGSON (2026-12-13) với credentials/URL/nội dung
đặc thù Nông Sơn đã gỡ bỏ, thay bằng giá trị Quế Phước đã kiểm chứng hoặc để
trống + TODO. Đánh dấu `[x]` khi xong.

Đã kiểm chứng khi fork (2026-12-13):
- Cổng TTĐT chính thức: `https://quephuoc.danang.gov.vn` — footer "Trang thông
  tin điện tử xã Quế Phước", **chạy CMS14/DNN giống Nông Sơn**. Footer ghi địa
  chỉ "Thôn Bình Yên, xã Quế Phước, Tp Đà Nẵng", email
  `ubndxaquephuoc@danang.gov.vn`, nhãn "Điện thoại:" để trống.
- Ranh giới hành chính trên OpenStreetMap: "Xã Quế Phước" (relation 19337513),
  điểm đại diện 15.6415045, 107.9862948 — dùng cho quả địa cầu ở trang đăng
  nhập AdminWeb.
- Theo công văn đề nghị phê duyệt (`Documents/`): tên Mini App "Quế Phước Số",
  Mini App ID `2763979176620500612`, OA "Xã Quế Phước - Tp Đà Nẵng", OA ID
  `3464948016957654453`. (Phần đơn vị/người liên hệ trong công văn còn ghi xã
  Tuyên Hóa — mẫu cũ, chưa dùng.)

## 1. Thông tin cơ bản & thương hiệu

- [x] Tên hiển thị **"Quế Phước Số"** — `MiniApp/app-config.json`,
      `MiniApp/index.html`, `SiteInfo.branding.appName` (seed / AdminWeb),
      trang Điều khoản trong `Backend/src/app.js`.
- [x] Mini App ID trong `MiniApp/zmp-cli.json` và `MiniApp/.env.example`.
- [ ] Domain production — **đang đặt theo mẫu, chưa trỏ DNS/chưa có SSL**:
      `quephuoc.dxvtech.vn` (MiniApp web mirror), `quephuocapi.dxvtech.vn`
      (Backend), `quephuocadmin.dxvtech.vn` (AdminWeb). Nếu khác thì sửa:
      `MiniApp/src/data/api-config.js`, `MiniApp/vite.config.js`
      (`preview.allowedHosts`), `Backend/src/config/index.js` (`publicUrl`),
      `CGY1022_DEFAULT_EMAIL`, `.github/workflows/sync-lich-cup-dien.yml`.
- [ ] VPS: tạo `/var/www/quephuoc` (owner `deploy`), PM2 `quephuoc` (MiniApp)
      + `quephuoc-backend`, Nginx 3 site. **Chọn cổng còn trống** cho Backend
      và MiniApp trên VPS dùng chung (khác cổng của Trà Liên/Nông Sơn/...).
- [ ] **Logo thật của xã — hiện VẪN LÀ LOGO NÔNG SƠN** (chỉ đổi tên file):
      `MiniApp/src/static/logo-quephuoc.png`,
      `Backend/public/brand/logo-quephuoc.png` (thumbnail chia sẻ),
      `Frontend/AdminWeb/src/images/logoquephuoc.jpg`. Thay bằng logo Quế
      Phước, giữ nguyên tên file.
- [ ] (Tuỳ chọn) Màu chủ đạo/thiết kế: đang dùng bộ thiết kế của Nông Sơn
      (`MiniApp/src/css/ns.css`, `app.scss`).

## 2. Hạ tầng dữ liệu

- [ ] MongoDB Atlas: tạo **database riêng** `quephuoc` (KHÔNG dùng chung
      database `nongson` — collection và token Zalo trong `Setting` sẽ đè lên
      nhau), điền `MONGO_URI` trong `Backend/.env`.
- [ ] Tạo `Backend/.env`, `MiniApp/.env`, `Frontend/AdminWeb/.env` từ
      `.env.example` (khi clone **không** copy `.env` thật của Nông Sơn).
- [ ] `JWT_SECRET` thật (chuỗi ngẫu nhiên dài) trong `Backend/.env`.
- [ ] `PUBLIC_URL` = domain API thật.
- [ ] Cloudinary / Upstash Redis (**tuỳ chọn**) — để trống thì lưu ảnh trên
      VPS / rate-limit RAM.

## 3. Zalo

- [ ] **Zalo OA** của xã Quế Phước: điền `ZALO_APP_ID/APP_SECRET/OA_TOKEN/
      REFRESH_TOKEN` (+ tuỳ chọn `ZALO_OA_SECRET_KEY`), `ZALO_OA_ID=3464948016957654453`
      vào `Backend/.env`; test `POST /api/broadcast/followers/sync`.
- [ ] Thẻ xác minh domain `zalo-platform-site-verification` cho domain mới —
      `Backend/src/app.js` và `Frontend/AdminWeb/index.html` (đang để TODO, đã
      gỡ mã của Nông Sơn).
- [ ] Trang `/dieu-khoan-su-dung` (`Backend/src/app.js`): đã có địa chỉ +
      email từ cổng TTĐT, **còn thiếu số điện thoại** — bắt buộc rà lại trước
      khi gửi Zalo duyệt bản phát hành.
- [ ] Tự động đăng tin lên Zalo OA (`ZALO_ARTICLE_ENABLED`) / Gửi thẻ tin:
      chỉ bật sau khi cào được tin + chạy `node scripts/backfill-news-zalo-skip.js`.

## 4. Tích hợp thành phố / nguồn dữ liệu

- [ ] **Tin tức** (`NEWS_SOURCE_URL`): parser CMS14 kế thừa từ Nông Sơn; đối
      chiếu `CATEGORIES` trong `Backend/src/services/newsScrapeService.js` với
      menu "Tin tức - Sự kiện" thật của quephuoc.danang.gov.vn rồi điền
      `NEWS_SOURCE_URL=https://quephuoc.danang.gov.vn`. Kiểm tra cả
      `parseNewsDetail` (trang chi tiết).
- [ ] **Văn bản - Chính sách** (`VAN_BAN_SOURCE_URL`): tìm trang văn bản trên
      cổng Quế Phước, kiểm tra cấu trúc bảng khớp `vanBanService.js`.
- [ ] **Lịch cắt điện**: xác định điện lực phụ trách xã Quế Phước + trang
      xenvn.com tương ứng → `XENVN_URL` (+ `EVNCPC_*`, và mã trong
      `sync-lich-cup-dien.yml` nếu dùng workflow dự phòng).
- [ ] **Cổng góp ý 1022**: tài khoản riêng hay dùng chung → `CGY1022_*`, chạy
      `node scripts/probe-cgy1022.js` rồi `node scripts/cgy1022-map-categories.js`.
- [ ] **IOCTC** (`tctthc.1022.vn`): `IOCTC_USERNAME/PASSWORD`.
- [ ] **Bản đồ số** `bando.danang.gov.vn/?ward=Quế Phước` (tab Liên hệ +
      quick-link "Bản đồ"): trang có phản hồi, chưa kiểm tra lọc đúng địa giới.

## 5. Nội dung (seed)

- [ ] `node Backend/scripts/seed.js` — superadmin `admin` / `Admin@123`
      (**đổi mật khẩu ngay**) + danh mục phản ánh mặc định.
- [ ] `node Backend/scripts/seed-app-links.js` — icon/liên kết MiniApp.
- [ ] `node Backend/scripts/seed-tthc.js` — thủ tục mẫu, cán bộ xã rà lại.
- [ ] `Backend/scripts/seed-site-content.js`: đã có tên xã, địa chỉ, email,
      website, OA ID. **Còn trống**: SĐT/hotline, giờ làm việc, công an xã,
      xã cũ trước sắp xếp (`sapXepTu`), dân số/diện tích, danh sách thôn, nội
      dung Văn hóa & Du lịch. Không suy đoán.
- [ ] `node Backend/scripts/seed-van-hoa-du-lich.js` (sau khi cào được tin):
      regex chọn tin (lễ hội, STEM, hội trại, OCOP, tag "Di tích") viết theo
      tin Nông Sơn — rà lại theo tin thật của Quế Phước.
- [ ] Video Kỹ năng PCTT: copy thư mục `Backend/media/pctt-videos` (~166MB,
      ngoài git, dùng chung được) từ VPS/máy Nông Sơn sang `Backend/media/`.

## 6. AI

- [ ] `ANTHROPIC_API_KEY` cho Trợ lý số (để trống thì chatbot tự tắt, 503).

## 7. CI/CD

- [ ] `git init`, tạo repo GitHub + secret `VPS_HOST`, `VPS_DEPLOY_SSH_KEY`
      (và `LICH_CUP_DIEN_INGEST_SECRET` nếu dùng workflow dự phòng). Kiểm tra
      `.github/workflows/deploy.yml` khớp `/var/www/quephuoc` + tên PM2 thật.
