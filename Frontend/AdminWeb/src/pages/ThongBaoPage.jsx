import { Megaphone } from 'lucide-react'
import SimpleCrudPage from '@/components/SimpleCrudPage'

// "Thông báo khác" hiển thị ở MiniApp (trang chủ + trang Thông báo).
// API: Backend/src/routes/notices.js (mount /api/notices).
const FIELDS = [
  { key: 'title', label: 'Tiêu đề', required: true, table: true, wide: true },
  { key: 'content', label: 'Nội dung', type: 'area', required: true, table: true },
]

export default function ThongBaoPage() {
  return (
    <SimpleCrudPage
      title="Thông báo"
      icon={Megaphone}
      endpoint="/api/notices"
      queryKey="notices"
      fields={FIELDS}
      itemName="thông báo"
      emptyText="Chưa có thông báo nào"
    />
  )
}
