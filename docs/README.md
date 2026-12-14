# Tài liệu dự án — Quế Phước Số

Mini App Zalo "Quế Phước Số" (xã Quế Phước, TP Đà Nẵng): đăng tin/cảnh báo qua
OA Zalo, tiếp nhận & đồng bộ phản ánh-góp ý lên Cổng góp ý thành phố, chatbot
hướng dẫn thủ tục hành chính/FAQ, tra cứu tiện ích an sinh xã hội (lịch cắt
điện, lịch y tế, văn bản - chính sách, hồ sơ TTHC...), cùng AdminWeb cho cán bộ
xã xử lý phản ánh và quản trị nội dung.

Kiến trúc: `Backend/` API Node/Express + MongoDB, `Frontend/AdminWeb/` React
admin, `MiniApp/` Zalo Mini App — xem [`../CLAUDE.md`](../CLAUDE.md) để biết
tổng quan kỹ thuật và quy ước, và [`SETUP_CHECKLIST.md`](./SETUP_CHECKLIST.md)
cho danh sách việc còn lại trước khi lên production.

- `Logo.png` — logo dùng cho MiniApp/AdminWeb/thumbnail chia sẻ.
- `Nâng Cấp CGY-Tài liệu mô tả API.docx` — tài liệu API Cổng góp ý 1022 của
  thành phố (dùng chung mọi xã).
- `Data.md` — thông tin truy cập (VPS, MongoDB) — **KHÔNG commit** (đã nằm
  trong `.gitignore`).
- `../Documents/` — công văn đề nghị phê duyệt tài khoản Zalo Mini App.
