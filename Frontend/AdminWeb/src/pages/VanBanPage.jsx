import { ScrollText } from 'lucide-react'
import SimpleCrudPage from '@/components/SimpleCrudPage'

// Mục "Văn bản - Chính sách" của MiniApp. Nhập tay ở đây; ngoài ra Backend tự cào
// thêm từ cổng TTĐT xã nếu đã cấu hình VAN_BAN_SOURCE_URL.
// API: Backend/src/routes/vanBan.js (mount /api/van-ban).
const CATEGORY_OPTIONS = [
  { value: 'quy-dinh', label: 'Quy định' },
  { value: 'chinh-sach', label: 'Chính sách' },
  { value: 'thong-bao', label: 'Thông báo' },
  { value: 'khac', label: 'Khác' },
]

const FIELDS = [
  { key: 'title', label: 'Tên / trích yếu văn bản', required: true, table: true, wide: true },
  { key: 'detailUrl', label: 'Link xem văn bản (PDF hoặc trang chi tiết)', required: true, wide: true, placeholder: 'https://...' },
  { key: 'soHieu', label: 'Số hiệu', table: true, placeholder: 'VD: 123/QĐ-UBND' },
  { key: 'ngayBanHanh', label: 'Ngày ban hành', type: 'date', table: true },
  { key: 'category', label: 'Loại', type: 'select', options: CATEGORY_OPTIONS, table: true },
  { key: 'source', label: 'Nguồn (tuỳ chọn)', placeholder: 'VD: UBND xã' },
]

export default function VanBanPage() {
  return (
    <SimpleCrudPage
      title="Văn bản - Chính sách"
      icon={ScrollText}
      endpoint="/api/van-ban"
      queryKey="van-ban"
      fields={FIELDS}
      itemName="văn bản"
      emptyText="Chưa có văn bản nào"
      note="Người dân bấm vào văn bản trên MiniApp sẽ mở link đã nhập."
    />
  )
}
