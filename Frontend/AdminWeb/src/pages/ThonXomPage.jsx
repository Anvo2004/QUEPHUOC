import { Home } from 'lucide-react'
import SimpleCrudPage from '@/components/SimpleCrudPage'

// Danh sách thôn hiển thị ở MiniApp (trang Thôn xóm, chọn thôn ở tab Công dân).
// API: Backend/src/routes/villages.js (mount /api/thon-xom).
const FIELDS = [
  { key: 'ten', label: 'Tên thôn', required: true, table: true, placeholder: 'VD: Phú Gia' },
  { key: 'thuTu', label: 'Thứ tự hiển thị', type: 'number', table: true, placeholder: '1, 2, 3...' },
  { key: 'biThu', label: 'Bí thư chi bộ', table: true },
  { key: 'thonTruong', label: 'Thôn trưởng', table: true },
  { key: 'matTran', label: 'Trưởng ban công tác Mặt trận' },
  { key: 'soHo', label: 'Số hộ', type: 'number', table: true },
  { key: 'danSo', label: 'Dân số (người)', type: 'number', table: true },
]

export default function ThonXomPage() {
  return (
    <SimpleCrudPage
      title="Thôn xóm"
      icon={Home}
      endpoint="/api/thon-xom"
      queryKey="thon-xom"
      fields={FIELDS}
      itemName="thôn"
      emptyText="Chưa có thôn nào"
      note="Xoá thôn mà công dân đã chọn thì hồ sơ của họ sẽ không còn thôn — nên đổi tên thay vì xoá."
    />
  )
}
