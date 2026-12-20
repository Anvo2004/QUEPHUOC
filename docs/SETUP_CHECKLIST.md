# Checklist vận hành — Quế Phước Số

Trạng thái triển khai (cập nhật 2026-12-14). Đánh dấu `[x]` khi xong.

## Đã kiểm chứng từ nguồn chính thức

- Cổng TTĐT: `https://quephuoc.danang.gov.vn` — tiêu đề "Trang TTĐT Xã Quế
  Phước - Thành phố Đà Nẵng", chạy CMS14/DNN.
- Trang "Giới thiệu chung": thành lập trên cơ sở nhập xã Quế Lâm, Phước Ninh,
  Ninh Phước; trụ sở thôn Bình Yên; diện tích 359,11 km²; dân số 14.162 người
  (7/2025); Chủ tịch UBND Tào Thị Tố Điểm. Footer: email
  `ubndxaquephuoc@danang.gov.vn`, **không công bố SĐT văn phòng**.
- Số thôn: trang Giới thiệu liệt kê 13 thôn (danh sách cũ), tin bầu cử trưởng
  thôn 29/11/2026 nói **10 thôn** → seed `soThon: 10`, danh sách thôn để trống.
- OpenStreetMap: "Xã Quế Phước" relation 19337513 (15.6415045, 107.9862948).
- Lịch cắt điện: feed xenvn "Điện lực Quế Sơn" (`dien-luc-que-son-pc05mm`) có
  các trạm Quế Lâm 1–5, Quế Phước 3, Quế phước T2, Dùi Chiêng.
- Công văn đề nghị phê duyệt (`Documents/`): Mini App ID `2763979176620500612`,
  OA "Xã Quế Phước - Tp Đà Nẵng" ID `3464948016957654453`. **Phần đơn vị/người
  liên hệ trong công văn còn ghi xã Tuyên Hóa — sửa trước khi gửi Zalo.**

## 1. Hạ tầng (VPS 123.30.48.104, user `deploy`)

- [x] Code: `/var/www/quephuoc` (clone `https://github.com/Anvo2004/QUEPHUOC.git`,
      repo đang **public**).
- [x] Backend PM2 `quephuoc-backend`, cổng **4003** → `https://quephuocapi.dxvtech.vn`.
- [x] MiniApp PM2 `quephuoc` (`PORT=3017 npm run serve`) →
      `https://quephuoc.dxvtech.vn/zapps/2763979176620500612/`.
- [x] AdminWeb tĩnh `Frontend/AdminWeb/www` → `https://quephuocadmin.dxvtech.vn`.
- [x] Nginx 3 site + SSL Let's Encrypt (certbot tự gia hạn).
- [x] MongoDB Atlas project QUEPHUOC, database `quephuoc`.
- [x] Video Kỹ năng PCTT: `Backend/media/pctt-videos` (166MB).
- [ ] Atlas Network Access đang `0.0.0.0/0` — nên thu hẹp về IP VPS
      `123.30.48.104/32` (+ IP máy quản trị).
- [ ] Đổi mật khẩu root VPS và mật khẩu MongoDB (đã gửi qua chat/`docs/Data.md`).
- [ ] CI/CD: `.github/workflows/deploy.yml` cần secret `VPS_HOST`,
      `VPS_DEPLOY_SSH_KEY` trên GitHub (tạo key mới cho `deploy`, thêm public key
      vào `/home/deploy/.ssh/authorized_keys`). Chưa có thì deploy tay:
      `su - deploy` → `cd /var/www/quephuoc && git pull` → build/restart như
      `deploy.yml`.

## 2. Tài khoản & bảo mật

- [ ] **Đổi mật khẩu `admin` / `Admin@123`** ngay khi đăng nhập AdminWeb lần đầu.
- [ ] Tạo tài khoản lãnh đạo (`dept_leader`) / cán bộ (`officer`) + gắn
      Zalo User ID để nhận thông báo giao việc.

## 3. Zalo (cập nhật 2026-12-14)

- [x] `ZALO_APP_ID` / `ZALO_APP_SECRET` (app Zalo Developers "Xã Quế Phước",
      ID 2119399243633485285) — "Phản ánh của tôi" đã xác thực token (401 với
      token giả, không còn 503).
- [x] `ZALO_OA_TOKEN` hợp lệ: OA "Xã Quế Phước - Tp Đà Nẵng"
      (3464948016957654453), 245 người quan tâm, đồng bộ danh sách OK.
- [x] `ZALO_REFRESH_TOKEN` hợp lệ (cặp token thứ 2, 2026-12-14): đã làm mới
      thành công 1 lần; Backend tự làm mới ~23h/lần. Bản đang dùng luôn nằm
      trong collection `Setting` (khoá `quephuoc_zalo_*`), ưu tiên hơn `.env`.
      Refresh token chỉ dùng được 1 lần — KHÔNG đem dùng ở công cụ/máy khác.
      Nếu Zalo báo -14014 (token bị đổi ở nơi khác): lấy CẶP token mới ở Zalo
      Developers → app → Official Account, sửa `Backend/.env`, xoá các khoá
      `quephuoc_zalo_*` trong `Setting`, rồi `pm2 restart quephuoc-backend`.
- [ ] Tự động gửi thẻ tin cho người quan tâm OA: đang **TẮT** (mặc định) — bật ở
      AdminWeb → Gửi tin nhắn Zalo → Thẻ tin khi xã sẵn sàng; chỉ gửi tin mới cào
      SAU lúc bật. Gắn Zalo User ID cho admin để dùng "Gửi thử cho tôi" trước.
- [ ] `ZALO_OA_SECRET_KEY` (tuỳ chọn — xác thực chữ ký webhook OA).
- [ ] Thẻ `zalo-platform-site-verification` cho domain (Backend `src/app.js`,
      `Frontend/AdminWeb/index.html`) — lấy mã ở Zalo Developers → Xác thực domain.
- [ ] Trang `/dieu-khoan-su-dung`: bổ sung **SĐT UBND xã** trước khi gửi duyệt.
- [ ] Deploy MiniApp lên Zalo (`zmp deploy`) và gửi duyệt bản phát hành.
- [ ] Zalo Mini App Console → Cấu hình → **Domain**: khai báo
      `messenger.svc.chative.io` để bong bóng chat "Trợ lý Công dân số" hiện trong
      app Zalo thật (nút "Bắt đầu trò chuyện" mở trang chat bằng openWebview, chạy
      được cả khi chưa khai báo).

## 4. Tích hợp thành phố

- [x] **Cổng góp ý 1022** (`CGY1022_*`, bật 2026-12-14): dùng tài khoản chung
      của thành phố trên `https://gopy.danang.gov.vn` (giống Nông Sơn, Trà Liên),
      Basic Auth + `POST /api/gopy` (khác tài liệu API 2022). Probe chỉ-đọc OK.
      Mỗi phản ánh tự đẩy lên 1022, dân nhận mã qua Zalo, lỗi thì retry 10 phút/lần.
      ⚠️ Từ nay **KHÔNG gửi phản ánh test lên production** — sẽ vào thẳng hệ
      thống thành phố. Nên xác nhận với đơn vị quản lý 1022 việc dùng chung tài khoản.
- [x] Tiện ích "Tra cứu hồ sơ (TTHC)" (lối tắt + mục dịch vụ + quét QR mã hồ
      sơ) mở Cổng DVC Quốc gia
      `https://vpcp.dichvucong.gov.vn/p/home/dvc-tra-cuu-ho-so.html` (2026-12-14).
- [ ] **IOCTC** (`IOCTC_USERNAME/PASSWORD`, tuỳ chọn): chỉ cần nếu muốn tra cứu
      hồ sơ TTHC ngay trong MiniApp thay vì mở Cổng DVC Quốc gia.
- [ ] **Văn bản** (`VAN_BAN_SOURCE_URL`): cổng hiện chỉ có 2 văn bản "(demo)" —
      điền `https://quephuoc.danang.gov.vn/van-ban` khi xã đăng văn bản thật.
- [x] Trợ lý Công dân số (MiniApp `/tro-ly-so`) dùng chatbot Chative "Danang AI"
      (kênh `scb775aa9-bba8-4cdb-8ae2-4dd283959fb3`, 2026-12-14) — form Tên/Email
      trước khi chat cấu hình bên Chative. `ANTHROPIC_API_KEY` không còn cần cho
      MiniApp (route `/api/public/assistant/ask` vẫn giữ, tự tắt khi thiếu key).
- [ ] Bản đồ số `bando.danang.gov.vn/?ward=Quế Phước`: kiểm tra lọc đúng địa giới.

## 5. Nội dung (sửa qua AdminWeb → Nội dung MiniApp)

- [x] Tin tức tự cào từ cổng TTĐT (3 lần/ngày) — 62 tin lần đầu.
- [x] Lịch cắt điện tự cào (30 phút/lần).
- [ ] SĐT/hotline, giờ làm việc, công an xã.
- [x] Tên 10 thôn (xã cung cấp 2026-12-20) — nạp vào DB đang chạy bằng
      `cd Backend && node scripts/seed-villages.js` (upsert theo tên, chạy lại an toàn).
- [ ] Bí thư/thôn trưởng/mặt trận, số hộ, dân số từng thôn (AdminWeb chưa có
      trang sửa thôn — hiện chỉ qua API `/api/thon-xom`).
- [ ] Văn hóa & Du lịch (cổng đang "Đang cập nhật"); thủ tục hành chính mẫu
      (`seed-tthc.js`) cần cán bộ rà lại.
