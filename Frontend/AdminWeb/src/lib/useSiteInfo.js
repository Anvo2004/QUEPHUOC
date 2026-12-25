import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

// Tên/địa danh/toạ độ của xã cho AdminWeb (Sidebar, Tổng quan, trang đăng nhập) —
// đọc từ SiteInfo qua endpoint public (dùng được cả trước khi đăng nhập), sửa ở
// "Nội dung MiniApp". KHÔNG ghi cứng tên xã trong code; chưa có dữ liệu thì chuỗi
// rỗng và giao diện dùng từ chung ("UBND xã").
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '')
const str = (v) => (typeof v === 'string' ? v.trim() : '')
const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

export function deriveSite(info) {
  const b = info?.branding || {}
  const c = info?.contact || {}
  const unit = str(b.unitType)
  const name = str(b.communeName)
  const phrase = name ? `${unit ? `${unit} ` : ''}${name}` : ''
  const lat = num(b.latitude)
  const lng = num(b.longitude)
  const province = str(b.province)
  return {
    appName: str(b.appName),
    communeName: name,
    phrase, // "xã ..."
    title: cap(phrase), // "Xã ..."
    office: str(c.officeName) || (phrase ? `UBND ${phrase}` : ''),
    province,
    badge: str(b.badge),
    logoUrl: str(b.logoUrl),
    geo: lat !== null && lng !== null ? { lat, lng } : null,
    boundarySearch: str(b.boundarySearch) || [cap(phrase), province].filter(Boolean).join(', '),
  }
}

export function useSiteInfo() {
  const { data, isSuccess } = useQuery({
    queryKey: ['public-site-info'],
    queryFn: () => api.get('/api/public/site-info').then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  })
  const site = deriveSite(data)

  useEffect(() => {
    if (site.appName) document.title = `${site.appName} — Quản trị`
  }, [site.appName])

  return { ...site, loaded: isSuccess }
}
