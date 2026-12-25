# MINIAPP_QUEPHUOC

Mini App Zalo "Quế Phước Số" (xã Quế Phước, TP Đà Nẵng; Mini App ID
`2763979176620500612`, OA "Xã Quế Phước - Tp Đà Nẵng") — xem [docs/README.md](docs/README.md)
cho mô tả tính năng và [docs/SETUP_CHECKLIST.md](docs/SETUP_CHECKLIST.md) cho
danh sách credentials/quyết định còn thiếu trước khi chạy production.

Dự án được dựng (fork + rebrand, 2026-12-13) từ bộ mã MiniApp xã dùng chung —
cùng kiến trúc với MINIAPP_TRALIEN, MINIAPP_THANGDIEN — xem
[.claude/rules/branding-and-config.md](.claude/rules/branding-and-config.md)
nếu cần fork dự án này sang một xã khác lần nữa.

## Kiến trúc

3 app độc lập, dùng chung 1 MongoDB — chi tiết:
[.claude/rules/architecture.md](.claude/rules/architecture.md).

- `Backend/` — Node.js/Express + Mongoose (MongoDB), cổng 4000 khi chạy local
  (trên VPS dùng chung phải là cổng riêng, xem `Backend/.env.example`).
- `Frontend/AdminWeb/` — React + Vite, dashboard cho cán bộ xã.
- `MiniApp/` — Zalo Mini App (React + `zmp-sdk`/`zmp-ui`, build bằng `zmp-vite-plugin`).

## Chạy local

Mỗi app có `.env` riêng (tạo từ `.env.example` với placeholder — điền giá
trị thật theo `docs/SETUP_CHECKLIST.md` trước khi test tính năng cần DB/API
ngoài).

```
cd Backend && npm install && npm run dev        # http://localhost:4000
cd Frontend/AdminWeb && npm install && npm run dev
cd MiniApp && npm install && npm run start       # Zalo Mini App dev server
```

Hoặc `docker-compose up` từ root (build cả 3 image, không có container DB —
Mongo là Atlas ngoài).

## Quy ước thêm 1 module "tra cứu" mới

Các mục tra cứu (lịch cắt điện, trợ cấp, lịch y tế...) đều theo cùng 1 pattern
5 lớp — xem ví dụ đầy đủ ở "Lịch y tế": `Backend/src/models/LichYTe.js`,
`Backend/src/routes/lichYTe.js` (CRUD admin), khối `/lich-y-te` trong
`Backend/src/routes/publicLookup.js` (đọc public, tra theo tháng/năm),
`Frontend/AdminWeb/src/pages/LichYTePage.jsx` + mục nav trong `Sidebar.jsx`,
`MiniApp/src/pages/lich-y-te.jsx` + route trong `MiniApp/src/app.jsx` + icon
"Tiện ích nhanh" (lưu MongoDB collection `AppLink` — thêm qua AdminWeb → "Icon
& liên kết MiniApp", và vào `Backend/scripts/seed-app-links.js` cho DB mới).
Thêm module mới thì copy đúng 5 điểm chạm này.

## Quy ước khác

- Tích hợp ngoài (Cloudinary, Upstash, Zalo OA, CGY1022, IOCTC, Anthropic...)
  luôn tự tắt gracefully khi thiếu config (`isConfigured()` hoặc guard đầu
  hàm) thay vì throw — xem `Backend/src/services/assistantService.js`,
  `Backend/src/services/hoSoService.js` làm ví dụ. Theo đúng pattern này khi
  thêm tích hợp mới.
- Không hardcode domain/URL của bên thứ ba (cổng thông tin xã, mã điện lực...)
  — luôn qua `Backend/src/config/index.js` với fallback rỗng `""`, không đoán
  giá trị. Xem [.claude/rules/secrets.md](.claude/rules/secrets.md).
- **Cổng TTĐT xã Quế Phước (quephuoc.danang.gov.vn) chạy CMS14/DNN.**
  `newsScrapeService.js` (danh sách `div.tinchinh` + trang chi tiết
  `.qti_gioithieu`/`.qti_ct_noidung`) và `vanBanService.js` (bảng `rgRow` ở
  `/van-ban`) đã đối chiếu với cổng ngày 2026-12-14; `CATEGORIES` lấy từ menu
  thật. Cổng đổi menu/giao diện thì kiểm tra lại các selector này.
- **Không ghi cứng tên/địa danh/thông tin hiển thị của xã trong code** (tên
  app/xã/tỉnh, liên hệ, toạ độ, ảnh đầu trang, kênh chatbot, link ngoài...) — ở
  cả 3 app. Đặt trong singleton `SiteInfo` (`Backend/src/models/SiteInfo.js` —
  khai báo key mới, Mongoose bỏ key lạ), đọc qua `useSite()` ở MiniApp,
  `lib/useSiteInfo.js` ở AdminWeb, `services/siteIdentity.js` ở Backend (lời
  nhắn Zalo, payload 1022, tác giả bài OA, trang điều khoản), thêm ô sửa ở
  `Frontend/AdminWeb/src/pages/SiteContentPage.jsx` (mảng `GROUPS`), thêm giá
  trị mặc định vào `SITE_INFO` trong `Backend/scripts/seed-site-content.js` và
  vào `KEYS` của `Backend/scripts/backfill-site-info-keys.js` (chạy trên DB đã
  có sau khi deploy — chỉ ghi khối còn thiếu). Danh sách (thôn, thông báo...)
  thì theo pattern CRUD, trang AdminWeb dùng `components/SimpleCrudPage.jsx`.
- MiniApp dùng `memoryRouter` (không phải browser URL router) — lý do giải
  thích trong comment ở `MiniApp/src/app.jsx`.
- **Kiểm duyệt Zalo (đã bị từ chối 2026-12-23 vì 2 lỗi dưới đây):**
  - *Liên kết ngoài* chỉ được mở tên miền `.gov.vn`, cộng các tên miền cán bộ
    khai báo ở AdminWeb → Nội dung MiniApp → "Tên miền khác được phép mở"
    (`SiteInfo.links.allowedDomains`). Luôn mở qua `openExternal()`
    (`MiniApp/src/utils/open-external.js`), không gọi thẳng `openWebview`.
    Backend chặn cùng quy tắc ở `Backend/src/utils/linkPolicy.js`. Tính năng AI
    (chatbot Chative) phải mở *nhúng trong app*, không mở trang chat ngoài.
  - *Xin quyền* (tên/ảnh, số điện thoại, vị trí): không xin khi vừa mở trang,
    chỉ khi người dùng bấm nút liên quan, và hiện màn giải thích trước —
    dùng `usePermissionExplainer()` (`MiniApp/src/components/permission-explainer.jsx`).
    `getUserInfo({})` (không `autoRequestPermission`) chỉ lấy mã định danh, không hiện hộp xin quyền.
- **Font chữ MiniApp:** chỉ Be Vietnam Pro 400–800, tự host WOFF2 (latin +
  latin-ext + vietnamese) ở `MiniApp/src/static/fonts/` + `src/css/fonts.css`;
  không gọi Google Fonts, không dùng 900/100–300, không thêm font thứ ba. Space
  Grotesk (class `.qp-code`) chỉ cho mã ngắn không dấu. Thang chữ theo vai trò:
  tên xã 26/800, tiêu đề trang 22/800, con số lớn 20–28/800 (`tabular-nums`),
  tiêu đề mục 16/700, tiêu đề thẻ 14.5–15/700, nút 14–14.5/700, nhãn/tab/huy
  hiệu 12–13/600, dòng phụ 13/500, nhãn icon tiện ích 12.5/500, nội dung
  14/400 dòng 1.5; tối thiểu 12px; giãn chữ âm ≤ -0.5px, chữ in hoa +0.04em.
  Ngoại lệ có chủ ý — form Phản ánh theo bản thiết kế riêng (`report-form.css`):
  chữ trong ô nhập 14/600, nội dung dài dòng 1.6, nút vị trí 12.5/700, dòng GPS
  và link "Xoá địa điểm" 11/400 (link gạch chân), hộp lỗi 12/600.
  Chữ trên ảnh phải có lớp phủ tối (`.qp-photo__shade`, nền kính tối cho ô số
  liệu) — đạt WCAG AA. Chữ dài quá khung thì rút gọn câu chữ, không thu nhỏ chữ.
- **Giao diện "Sơn thủy" (2026-12-25) cho 5 tab chính + thanh tab dưới** (Trang
  chủ, Dịch vụ, Phản ánh, Liên hệ, Công dân): CSS ở `MiniApp/src/css/sonthuy.css`
  (nạp sau `qp.css` trong `main.jsx`, cũng đổi biến màu `--qp-*` nên trang con
  theo bộ màu mới), khối dùng chung ở `MiniApp/src/components/st/st-ui.jsx`
  (`StHero` — phần đầu giữ ảnh banner chạy luân phiên `heroImages`, lớp phủ tối
  trung tính, chấm vị trí ảnh, mép sóng; `StSection`, `StRow`…), icon 3D SVG ở
  `components/st/icon3d.jsx` (`AppIcon3D` đổi tên icon Material của AppLink sang
  icon 3D qua `APP_ICON_TO_3D`, không có thì dùng icon cũ). Bộ màu: xanh lúa
  #6DB12E, xanh rừng #1F5A3C, xanh sông #1C7FA6, cam #C2550A, nền #F3F7F0, chữ
  #15291C/#4F604C. Thang chữ riêng trên 5 tab này: tiêu đề phần đầu 26/800, tiêu
  đề mục 17/800, nhãn icon tiện ích 12.5/500, chữ trong ô nhập Phản ánh 15/500,
  nhãn ô nhập 14/600, con số lớn thẻ Liên hệ 36/800. Trang con (Văn hoá, Lịch y
  tế…) vẫn giữ bố cục cũ.
- Ảnh banner Trang chủ (`SiteInfo.branding.heroImages`) chỉ đổi qua
  `/api/hero-images` (`Backend/src/routes/heroImages.js`, khung quản lý ở
  `Frontend/AdminWeb/src/components/site/HeroBannerManager.jsx`). `PUT /api/site-info`
  giữ nguyên danh sách này. Ảnh tải lên nằm ở `Backend/public/images/banner/`
  (ngoài git), bộ mặc định ở `Backend/public/brand/hero/`.
- Logo MiniApp (`branding.logoUrl/logoWidth/logoHeight/logoShape`) cũng vậy: chỉ
  đổi qua `/api/site-logo` (`Backend/src/routes/siteLogo.js`, khung quản lý
  `Frontend/AdminWeb/src/components/site/LogoManager.jsx`), `PUT /api/site-info`
  giữ nguyên (`MANAGED_BRANDING_KEYS` trong `routes/siteContent.js`). MiniApp vẽ
  logo qua `MiniApp/src/components/site-logo.jsx`; ảnh tải lên ở
  `Backend/public/images/logo/` (ngoài git), logo mặc định
  `Backend/public/brand/logo-quephuoc.png` (+ bản đóng gói `MiniApp/src/static/`).
- **`Frontend/AdminWeb/.env` (`VITE_API_URL`) được Vite build vào bundle tĩnh
  lúc `npm run build`, không đọc lại lúc chạy.** Trên VPS, file này PHẢI là
  domain API thật (`https://quephuocapi.dxvtech.vn` — Backend PM2 `quephuoc-backend`, cổng 4003
  trên VPS), KHÔNG phải `http://localhost:4000` (giá trị đúng cho dev local nhưng
  sai khi build production — gây lỗi "Đăng nhập thất bại" vì trình duyệt người
  dùng gọi `localhost` của chính máy họ, không phải server). Đổi `.env` xong
  phải `npm run build` lại thì mới có hiệu lực (Nginx serve tĩnh, không có gì
  để restart).
- **Không bao giờ SFTP/ghi trực tiếp 1 file CODE lên `/var/www/quephuoc` trên
  VPS trước khi commit nó vào git** (chỉ `.env` — vốn gitignore, không git
  quản lý — mới an toàn để ghi thẳng). Nếu file đó sau này được commit + push,
  `git pull` trên VPS sẽ báo lỗi *"untracked working tree files would be
  overwritten by merge"* và **toàn bộ job deploy CI/CD fail** (đã gặp thật ở
  Trà Liên 2026-09-15, `.github/workflows/deploy.yml` dùng `set -e` nên 1 bước
  fail là dừng hết, MiniApp/Backend/AdminWeb đều không được build/restart dù
  GitHub Actions báo "failure" rõ ràng — cần đọc đúng `conclusion`, không chỉ
  `status: completed`, khi kiểm tra kết quả run). Cách sửa khi đã lỡ dính:
  SSH vào, xoá các file untracked trùng tên trên VPS, `git pull` lại, rồi tự
  chạy lại đúng trình tự trong `deploy.yml`.
