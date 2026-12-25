import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Save, SlidersHorizontal } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import HeroBannerManager from '@/components/site/HeroBannerManager'
import LogoManager from '@/components/site/LogoManager'
import { isAllowedExternalUrl } from '@/lib/linkPolicy'

// Mọi thông tin hiển thị trong MiniApp (tên xã, liên hệ, nội dung trang Dịch vụ, số liệu dân số...)
// đều nằm ở đây — MiniApp đọc trực tiếp từ backend nên sửa xong là có hiệu lực ngay, không phải
// build/deploy lại app. Kiểu trường: text (mặc định) | area (nhiều dòng) | lines (mỗi dòng 1 mục)
// | tags (cách nhau bằng dấu phẩy) | stats (mỗi dòng "giá trị | nhãn") | records (mỗi dòng 1 mục,
// các cột cách nhau bằng "|", theo thứ tự `cols`).
// doc: tài liệu lưu (site = /api/site-info, duLich = /api/du-lich, vanHoa = /api/van-hoa);
// path rỗng = trường nằm ngay gốc tài liệu.
// link: true = ô nhập liên kết MiniApp sẽ mở — cảnh báo ngay nếu tên miền không được phép
// (Zalo chỉ cho mở .gov.vn + "Tên miền khác được phép mở"); note = dòng hướng dẫn dưới ô.
const GROUPS = [
  {
    title: 'Thương hiệu & tên xã',
    hint: 'MiniApp, AdminWeb và tin nhắn Zalo ghép tên xã từ "Loại đơn vị" + "Tên xã" (VD: xã + Tên xã → "xã Tên xã"). Không có tên nào ghi cứng trong code — để trống thì app dùng từ chung.',
    doc: 'site',
    path: 'branding',
    fields: [
      { key: 'appName', label: 'Tên ứng dụng' },
      { key: 'shortName', label: 'Tên rút gọn' },
      { key: 'unitType', label: 'Loại đơn vị', placeholder: 'xã / phường / thị trấn' },
      { key: 'communeName', label: 'Tên xã', placeholder: 'Tên xã (không kèm chữ "xã")' },
      { key: 'province', label: 'Tỉnh/Thành phố', placeholder: 'VD: Thành phố ...' },
      { key: 'provinceShort', label: 'Tên ngắn của tỉnh/thành' },
      { key: 'badge', label: 'Nhãn dưới tên xã', placeholder: 'Chính quyền số' },
      {
        key: 'mapUrl',
        label: 'Link nút "Chỉ đường" (tab Liên hệ) — bản đồ số của xã',
        placeholder: 'https://...',
        link: true,
        note: 'Người dân bấm "Chỉ đường" ở tab Liên hệ sẽ mở link này. Nên dùng trang bản đồ .gov.vn có vị trí trụ sở UBND xã (trên trang đó có nút chỉ đường sang Google Maps). Link Google Maps trực tiếp không thuộc .gov.vn nên MiniApp không mở được.',
      },
      { key: 'latitude', label: 'Vĩ độ trung tâm xã (bản đồ trang đăng nhập AdminWeb)', placeholder: 'VD: 15.64' },
      { key: 'longitude', label: 'Kinh độ trung tâm xã', placeholder: 'VD: 107.98' },
      { key: 'boundarySearch', label: 'Chuỗi tìm ranh giới xã trên OpenStreetMap (để trống = "Tên xã, Tỉnh/Thành")' },
    ],
  },
  {
    title: 'Thông tin liên hệ UBND',
    doc: 'site',
    path: 'contact',
    fields: [
      { key: 'officeName', label: 'Tên cơ quan', placeholder: 'UBND xã ...' },
      { key: 'address', label: 'Địa chỉ trụ sở' },
      { key: 'phone', label: 'Số điện thoại' },
      { key: 'hotline', label: 'Hotline (số hiện ở nút "Gọi ngay")' },
      { key: 'hotline2', label: 'Hotline phụ' },
      { key: 'email', label: 'Email' },
      { key: 'website', label: 'Website (không có https://)', placeholder: 'VD: tenxa.danang.gov.vn' },
    ],
  },
  {
    title: 'Công an xã',
    doc: 'site',
    path: 'contact.policeStation',
    fields: [
      { key: 'name', label: 'Tên' },
      { key: 'address', label: 'Địa chỉ' },
      { key: 'phone', label: 'Điện thoại trực ban' },
    ],
  },
  {
    title: 'Zalo OA',
    doc: 'site',
    path: 'zaloOA',
    fields: [
      { key: 'id', label: 'ID Official Account' },
      { key: 'name', label: 'Tên OA' },
      { key: 'description', label: 'Mô tả ngắn', type: 'area' },
    ],
  },
  {
    title: 'Banner chuyển đổi số (Trang chủ)',
    doc: 'site',
    path: 'digitalTransform',
    fields: [
      { key: 'title', label: 'Tiêu đề' },
      { key: 'tags', label: 'Các nhãn (cách nhau bằng dấu phẩy)', type: 'tags' },
      { key: 'href', label: 'Link khi bấm vào banner (để trống = mở Trợ lý số)', placeholder: 'https://...' },
    ],
  },
  {
    title: 'Trang Dịch vụ',
    doc: 'site',
    path: 'servicesGuide',
    fields: [
      { key: 'eyebrow', label: 'Dòng nhỏ trên tiêu đề' },
      { key: 'heading', label: 'Tiêu đề' },
      { key: 'stats', label: 'Hai ô số liệu (mỗi dòng: giá trị | nhãn)', type: 'stats', placeholder: '100% | Mức độ 4\n24/7 | Trực tuyến' },
      { key: 'steps', label: 'Các bước nộp hồ sơ (mỗi dòng 1 bước)', type: 'lines' },
    ],
  },
  {
    title: 'Trợ lý Công dân số (chatbot)',
    hint: 'Mã kênh Chative: phần sau ".../channels/" trong đoạn mã nhúng do Chative/Danang AI cấp. Để trống = trang Trợ lý báo "chưa cấu hình".',
    doc: 'site',
    path: 'assistant',
    fields: [
      { key: 'chativeChannel', label: 'Mã kênh Chative', placeholder: 's081f86e2-...' },
      { key: 'name', label: 'Tên hiển thị của trợ lý', placeholder: 'Danang AI' },
      { key: 'topics', label: 'Các chủ đề gợi ý (mỗi dòng 1 chủ đề)', type: 'lines' },
    ],
  },
  {
    title: 'Liên kết dùng trong app',
    doc: 'site',
    path: 'links',
    fields: [
      { key: 'traCuuHoSo', label: 'Trang tra cứu hồ sơ TTHC (mở khi quét QR mã hồ sơ)', placeholder: 'https://vpcp.dichvucong.gov.vn/p/home/dvc-tra-cuu-ho-so.html', link: true },
      {
        key: 'allowedDomains',
        label: 'Tên miền khác được phép mở — mỗi dòng 1 tên miền. Mặc định MiniApp chỉ mở trang .gov.vn (quy định Zalo). Chỉ thêm trang do cơ quan nhà nước đăng ký (VD báo đài địa phương) hoặc đã được Zalo chấp thuận; thêm sai có thể khiến Zalo từ chối duyệt ứng dụng.',
        type: 'lines',
        placeholder: 'baodanang.vn',
      },
    ],
  },
  {
    title: 'Trang Du lịch',
    hint: 'Danh sách: mỗi dòng 1 mục, các cột cách nhau bằng dấu "|". Cột trống thì bỏ trống giữa hai dấu "|".',
    doc: 'duLich',
    path: '',
    fields: [
      { key: 'title', label: 'Tiêu đề trang' },
      { key: 'subtitle', label: 'Mô tả ngắn' },
      { key: 'diemNoiBat', label: 'Điểm nổi bật — Tên | Mô tả ngắn | Link ảnh | Biểu tượng (emoji) | Giới thiệu chi tiết | Link bài gốc', type: 'records', cols: ['title', 'subtitle', 'image', 'icon', 'desc', 'link'], placeholder: 'Tên điểm | Mô tả ngắn | https://... | 🏞️ | Giới thiệu khi bấm vào | https://...' },
      { key: 'diemThamQuan', label: 'Điểm tham quan — Tên | Giới thiệu | Địa chỉ | Link ảnh | Link bài gốc', type: 'records', cols: ['title', 'desc', 'address', 'image', 'link'] },
    ],
  },
  {
    title: 'Trang Văn hóa',
    hint: 'Danh sách: mỗi dòng 1 mục, các cột cách nhau bằng dấu "|".',
    doc: 'vanHoa',
    path: '',
    fields: [
      { key: 'title', label: 'Tiêu đề trang' },
      { key: 'subtitle', label: 'Mô tả ngắn' },
      { key: 'hoatDong', label: 'Hoạt động — Tên | Mô tả | Link ảnh | Biểu tượng | Link bài gốc', type: 'records', cols: ['title', 'desc', 'image', 'icon', 'link'] },
      { key: 'diSan', label: 'Di sản - Truyền thống — Tên | Mô tả ngắn | Link ảnh | Biểu tượng | Giới thiệu chi tiết | Địa chỉ | Link bài gốc', type: 'records', cols: ['title', 'subtitle', 'image', 'icon', 'desc', 'address', 'link'] },
      { key: 'diemNoiBat', label: 'Điểm văn hóa - tâm linh — Tên | Link ảnh | Biểu tượng | Giới thiệu chi tiết | Địa chỉ | Link bài gốc', type: 'records', cols: ['name', 'image', 'icon', 'desc', 'address', 'link'] },
      { key: 'tinTuc', label: 'Tin văn hóa — Tiêu đề | Tóm tắt | Nhãn | Ngày | Nguồn | Link bài | Link ảnh', type: 'records', cols: ['title', 'summary', 'tag', 'date', 'source', 'link', 'image'] },
    ],
  },
]

const DAN_SO_FIELDS = [
  { key: 'tongDanSo', label: 'Tổng dân số (người)' },
  { key: 'dienTichKm2', label: 'Diện tích (km²)' },
  { key: 'soThon', label: 'Số thôn' },
  { key: 'hoDan', label: 'Số hộ dân' },
]

const getIn = (obj, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
function setIn(obj, path, value) {
  const keys = path.split('.')
  const root = { ...obj }
  let cur = root
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value
    else {
      cur[k] = { ...(cur[k] || {}) }
      cur = cur[k]
    }
  })
  return root
}

// giá trị lưu → chuỗi trong ô nhập
function toText(type, v, cols = []) {
  if (v == null) return ''
  if (type === 'lines') return Array.isArray(v) ? v.join('\n') : ''
  if (type === 'tags') return Array.isArray(v) ? v.join(', ') : ''
  if (type === 'stats') return Array.isArray(v) ? v.map((s) => `${s.value} | ${s.label}`).join('\n') : ''
  if (type === 'records') return Array.isArray(v) ? v.map((r) => cols.map((c) => r?.[c] ?? '').join(' | ').replace(/( \| )+$/, '')).join('\n') : ''
  return String(v)
}
// chuỗi trong ô nhập → giá trị lưu
function fromText(type, t, cols = []) {
  if (type === 'lines') return t.split('\n').map((x) => x.trim()).filter(Boolean)
  if (type === 'tags') return t.split(',').map((x) => x.trim()).filter(Boolean)
  if (type === 'stats') {
    return t
      .split('\n')
      .map((line) => line.split('|').map((x) => x.trim()))
      .filter(([value, label]) => value && label)
      .map(([value, label]) => ({ value, label }))
  }
  if (type === 'records') {
    return t
      .split('\n')
      .map((line) => line.split('|').map((x) => x.trim()))
      .filter((parts) => parts[0])
      .map((parts, i) => ({ id: String(i + 1), ...Object.fromEntries(cols.map((c, j) => [c, parts[j] || ''])) }))
  }
  return t
}

function Field({ field, value, onChange, allowedDomains }) {
  const common = { value, onChange: (e) => onChange(e.target.value), placeholder: field.placeholder }
  const multi = ['area', 'lines', 'stats', 'records'].includes(field.type)
  const blocked = field.link && String(value || '').trim() && !isAllowedExternalUrl(value, allowedDomains)
  return (
    <div className={`space-y-1 ${multi || field.note ? 'md:col-span-2' : ''}`}>
      <Label className="text-xs">{field.label}</Label>
      {multi ? <Textarea rows={field.type === 'area' ? 2 : field.type === 'records' ? 5 : 4} {...common} /> : <Input {...common} />}
      {blocked && (
        <p className="text-xs text-red-600">
          Liên kết này không thuộc tên miền .gov.vn hoặc tên miền ở ô "Tên miền khác được phép mở" — MiniApp sẽ
          không mở được (quy định kiểm duyệt của Zalo).
        </p>
      )}
      {field.note && <p className="text-xs text-slate-500">{field.note}</p>}
    </div>
  )
}

const DOCS = {
  site: { url: '/api/site-info', key: 'site-info' },
  duLich: { url: '/api/du-lich', key: 'du-lich' },
  vanHoa: { url: '/api/van-hoa', key: 'van-hoa' },
}
const fullPath = (g, f) => (g.path ? `${g.path}.${f.key}` : f.key)

export default function SiteContentPage() {
  const queryClient = useQueryClient()
  const [docs, setDocs] = useState({})
  const [danSo, setDanSo] = useState(null)
  // Chữ đang gõ trong từng ô (theo "doc:path"). Giữ nguyên văn bản người dùng gõ — chỉ
  // chuyển sang dữ liệu khi lưu, để Enter xuống dòng ở ô "mỗi dòng 1 mục" không bị nuốt.
  const [drafts, setDrafts] = useState({})

  const qSite = useQuery({ queryKey: ['site-info'], queryFn: () => api.get(DOCS.site.url).then((r) => r.data) })
  const qDuLich = useQuery({ queryKey: ['du-lich'], queryFn: () => api.get(DOCS.duLich.url).then((r) => r.data) })
  const qVanHoa = useQuery({ queryKey: ['van-hoa'], queryFn: () => api.get(DOCS.vanHoa.url).then((r) => r.data) })
  const danSoQ = useQuery({ queryKey: ['dan-so'], queryFn: () => api.get('/api/dan-so').then((r) => r.data) })

  useEffect(() => {
    if (qSite.data && qDuLich.data && qVanHoa.data) {
      setDocs({ site: qSite.data, duLich: qDuLich.data, vanHoa: qVanHoa.data })
      setDrafts({})
    }
  }, [qSite.data, qDuLich.data, qVanHoa.data])
  useEffect(() => { if (danSoQ.data) setDanSo(danSoQ.data) }, [danSoQ.data])

  // Áp các ô đang gõ vào tài liệu trước khi gửi.
  function buildDocs() {
    let next = { ...docs }
    for (const g of GROUPS) {
      for (const f of g.fields) {
        const dk = `${g.doc}:${fullPath(g, f)}`
        if (dk in drafts) next = { ...next, [g.doc]: setIn(next[g.doc] || {}, fullPath(g, f), fromText(f.type, drafts[dk], f.cols)) }
      }
    }
    return next
  }

  const save = useMutation({
    mutationFn: async () => {
      const next = buildDocs()
      await Promise.all(Object.entries(DOCS).map(([k, d]) => api.put(d.url, next[k] || {})))
      const payload = { ...danSo }
      for (const f of DAN_SO_FIELDS) {
        const raw = payload[f.key]
        payload[f.key] = raw === '' || raw == null ? null : Number(String(raw).replace(',', '.'))
      }
      await api.put('/api/dan-so', payload)
    },
    onSuccess: () => {
      toast.success('Đã lưu — MiniApp cập nhật ngay, không cần build lại')
      for (const d of Object.values(DOCS)) queryClient.invalidateQueries({ queryKey: [d.key] })
      queryClient.invalidateQueries({ queryKey: ['dan-so'] })
      queryClient.invalidateQueries({ queryKey: ['public-site-info'] })
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Lỗi lưu dữ liệu'),
  })

  // Tên miền được phép mở (tính cả nội dung đang gõ ở ô "Tên miền khác được phép mở").
  const domainsDraft = drafts['site:links.allowedDomains']
  const allowedDomains = domainsDraft !== undefined ? domainsDraft : getIn(docs.site || {}, 'links.allowedDomains') || []

  if (!docs.site || !danSo) {
    return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div>
  }

  return (
    <div className="space-y-4 max-w-6xl">
      {/* Ảnh banner Trang chủ: lưu ngay từng thao tác (không theo nút "Lưu thay đổi"). */}
      <HeroBannerManager />
      {/* Logo MiniApp: có nút "Lưu và áp dụng" riêng (không theo nút "Lưu thay đổi"). */}
      <LogoManager />

    <div className="space-y-4 max-w-4xl">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5" /> Nội dung MiniApp
        </h1>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
          Lưu thay đổi
        </Button>
      </div>
      <p className="text-sm text-slate-500">
        Mọi thông tin hiển thị trong MiniApp được quản lý tại đây. Các mục bên dưới bấm "Lưu thay đổi"
        để lưu (khung ảnh banner phía trên lưu ngay từng thao tác). Người dân thấy nội dung mới mà không cần
        cập nhật hay gửi duyệt lại ứng dụng.
      </p>

      <Card className="p-4">
        <h2 className="font-semibold mb-1">Số liệu dân số - diện tích</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
          {DAN_SO_FIELDS.map((f) => (
            <Field
              key={f.key}
              field={f}
              value={danSo[f.key] ?? ''}
              onChange={(v) => setDanSo((d) => ({ ...d, [f.key]: v }))}
            />
          ))}
        </div>
      </Card>

      {GROUPS.map((g) => (
        <Card key={`${g.doc}:${g.path}`} className="p-4">
          <h2 className="font-semibold">{g.title}</h2>
          {g.hint && <p className="text-xs text-slate-500 mt-0.5">{g.hint}</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
            {g.fields.map((f) => {
              const dk = `${g.doc}:${fullPath(g, f)}`
              return (
                <Field
                  key={f.key}
                  field={f}
                  value={dk in drafts ? drafts[dk] : toText(f.type, getIn(docs[g.doc] || {}, fullPath(g, f)), f.cols)}
                  onChange={(t) => setDrafts((d) => ({ ...d, [dk]: t }))}
                  allowedDomains={allowedDomains}
                />
              )
            })}
          </div>
        </Card>
      ))}
    </div>
    </div>
  )
}
