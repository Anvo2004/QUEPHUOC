import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  GripVertical, ImagePlus, Images, Info, Loader2, Lock, RefreshCw, RotateCcw, Search, Trash2, TriangleAlert, Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSiteInfo } from '@/lib/useSiteInfo'
import { cn } from '@/lib/utils'

// ============================================================
// Khung "Ảnh banner Trang chủ" (đầu trang Nội dung MiniApp) — quản lý các ảnh chạy lần
// lượt trên banner đầu Trang chủ MiniApp. API: Backend/src/routes/heroImages.js.
//
// Quy tắc: chạy theo số vị trí, mỗi ảnh 5 giây, mờ dần; 1–12 ảnh; JPG/PNG/WEBP ≤ 8MB,
// tự thu nhỏ 1600px ngang (JPEG) trước khi gửi; mọi thao tác LƯU NGAY; bộ ảnh mặc định
// (danh sách rỗng trong DB); tài khoản Nhân viên (staff) chỉ được xem.
// Banner thật trên MiniApp ≈ 390×300 (gần 4:3, ảnh phủ kín khung, cắt phần thừa) —
// khung xem trước bên phải cắt ảnh đúng như vậy.
// Chữ trên giao diện: tiếng Việt, không thuật ngữ kỹ thuật; chữ ≥ 14px, nút cao ≥ 36px.
// ============================================================

const SLIDE_MS = 5000
const MAX_BYTES = 8 * 1024 * 1024
const MAX_WIDTH = 1600
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const SEEN_HINT = 'Mini App hiển thị khi người dân mở lại Trang chủ'
const HERO_RATIO = 390 / 300 // tỉ lệ khung banner thật trên MiniApp

const posLabel = (i, n) => (i === 0 ? 'Vị trí 1 · hiện đầu tiên' : i === n - 1 && n > 1 ? `Vị trí ${i + 1} · cuối cùng` : `Vị trí ${i + 1}`)

function errorText(err, fallback) {
  if (err?.userMessage) return err.userMessage
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.request && !err.response) return 'Mất kết nối mạng. Kiểm tra lại Internet rồi thử lại.'
  return fallback
}

function checkFile(file) {
  const okType = TYPES.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name || '')
  if (!okType) return `Tệp "${file.name}" không phải ảnh JPG, PNG hoặc WEBP. Hãy chọn tệp ảnh khác.`
  if (file.size > MAX_BYTES) return `Ảnh "${file.name}" lớn hơn 8MB. Hãy chọn ảnh nhỏ hơn hoặc thu nhỏ ảnh trước khi thêm.`
  return ''
}

// Thu nhỏ về tối đa 1600px ngang, xuất JPEG (giữ đúng chiều ảnh chụp từ điện thoại).
async function shrinkImage(file) {
  let source
  try {
    source = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    source = await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('decode'))
      img.src = URL.createObjectURL(file)
    }).catch(() => null)
  }
  if (!source) {
    const e = new Error('decode')
    e.userMessage = `Không đọc được ảnh "${file.name}". Tệp có thể bị hỏng — hãy chọn ảnh khác.`
    throw e
  }
  const w0 = source.width
  const h0 = source.height
  const scale = Math.min(1, MAX_WIDTH / w0)
  const w = Math.round(w0 * scale)
  const h = Math.round(h0 * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(source, 0, 0, w, h)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) {
    const e = new Error('encode')
    e.userMessage = `Không xử lý được ảnh "${file.name}". Hãy thử ảnh khác.`
    throw e
  }
  return blob
}

function ratioWarning(dim) {
  if (!dim) return ''
  const r = dim.w / dim.h
  if (r < 1) return 'Ảnh dọc — sẽ bị cắt nhiều trên Mini App'
  if (r < 1.15) return 'Ảnh gần vuông — phần trên và dưới sẽ bị cắt'
  if (r > 2.1) return 'Ảnh quá dài — hai bên sẽ bị cắt nhiều'
  return ''
}

// ---------- Hộp xác nhận (không dùng hộp thoại mặc định của trình duyệt) ----------
function ConfirmDialog({ open, title, children, image, confirmText, onCancel, onConfirm, busy }) {
  const cancelRef = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    cancelRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && !busy && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="hb-confirm-title">
      <button type="button" aria-label="Đóng" className="absolute inset-0 bg-slate-900/50" onClick={() => !busy && onCancel()} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        {image && <img src={image} alt="" className="mb-4 aspect-video w-full rounded-lg object-cover" />}
        <h3 id="hb-confirm-title" className="text-lg font-semibold text-slate-900">{title}</h3>
        <div className="mt-1 text-sm text-slate-600">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} variant="outline" className="h-10 text-sm" onClick={onCancel} disabled={busy}>Hủy</Button>
          <Button variant="destructive" className="h-10 text-sm" onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ---------- Xem trước như trên điện thoại ----------
function PhonePreview({ images, site }) {
  const [active, setActive] = useState(0)
  const [tick, setTick] = useState(0) // đổi để chạy lại bộ đếm khi bấm chấm
  const n = images.length

  useEffect(() => {
    if (active >= n) setActive(0)
  }, [n, active])
  useEffect(() => {
    if (n < 2) return undefined
    const t = setInterval(() => setActive((i) => (i + 1) % n), SLIDE_MS)
    return () => clearInterval(t)
  }, [n, tick])

  const pick = (i) => {
    setActive(i)
    setTick((t) => t + 1)
  }

  return (
    <div className="mx-auto w-[280px]">
      <div className="rounded-[2.25rem] border-[10px] border-slate-800 bg-slate-800 shadow-lg">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-[#F6F9F0]">
          {/* Banner: 280 × 215 ≈ đúng tỉ lệ khung thật 390 × 300 */}
          <div className="relative h-[215px] overflow-hidden bg-[#1A5FA8]">
            {images.map((src, i) => (
              <div
                key={src}
                className="absolute inset-0 bg-cover bg-center transition-opacity duration-[1400ms] ease-in-out"
                style={{ backgroundImage: `url("${src}")`, opacity: i === (active % Math.max(n, 1)) ? 1 : 0 }}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0f3d1a]/55 via-transparent to-[#0f3d1a]/10" />
            <div className="absolute left-3 right-3 top-3 flex items-center gap-2 text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[11px] font-bold text-red-700">
                {site.logoUrl ? <img src={site.logoUrl} alt="" className="h-9 w-9 rounded-full object-cover" /> : '★'}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold leading-tight drop-shadow">{site.title || site.appName || 'Trang chủ'}</span>
                <span className="block truncate text-[11px] leading-tight text-white/85">{site.province || ''}</span>
              </span>
            </div>
            <div className="absolute left-3 right-3 top-[60px] flex h-9 items-center gap-2 rounded-xl border border-white/30 bg-white/20 px-3 text-[11px] text-white/90 backdrop-blur-sm">
              <Search className="h-3.5 w-3.5" /> Tìm dịch vụ, thủ tục…
            </div>
            <svg className="absolute bottom-0 left-0 h-4 w-full" viewBox="0 0 430 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 14 Q110 2 220 10 T430 6 V24 H0Z" fill="#F6F9F0" />
            </svg>
          </div>
          {/* Chấm chỉ vị trí — bấm để xem nhanh ảnh đó */}
          <div className="flex flex-wrap justify-center gap-1.5 px-3 pb-1 pt-2">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => pick(i)}
                aria-label={`Xem ảnh vị trí ${i + 1}`}
                title={`Vị trí ${i + 1}`}
                className={cn(
                  'h-2.5 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1',
                  i === active ? 'w-6 bg-[#3E6B10]' : 'w-2.5 bg-slate-300 hover:bg-slate-400',
                )}
              />
            ))}
          </div>
          <div className="space-y-2 px-3 pb-4 pt-1" aria-hidden="true">
            <div className="h-11 rounded-xl bg-white shadow-sm" />
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-square rounded-xl bg-white shadow-sm" />)}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-slate-600" aria-live="polite">
        Đang xem: <b>vị trí {Math.min(active + 1, n)}</b> / {n} · mỗi ảnh 5 giây
      </p>
    </div>
  )
}

// ---------- Thẻ ảnh ----------
function BannerCard({
  url, index, count, dim, onDim, canEdit, locked, progress, isDefault,
  onMove, onReplace, onDelete, dragHandlers, indicator,
}) {
  const replaceRef = useRef(null)
  const warn = ratioWarning(dim)
  const onlyOne = count <= 1
  const disabled = !canEdit || locked
  const viewOnly = !canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined

  return (
    <div
      className={cn('relative flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm transition-shadow', dragHandlers.isDragging && 'opacity-50')}
      onDragOver={dragHandlers.onDragOver}
      onDrop={dragHandlers.onDrop}
      onDragLeave={dragHandlers.onDragLeave}
      data-banner-index={index}
    >
      {indicator === 'before' && <span className="pointer-events-none absolute -left-2 top-0 z-10 h-full w-1.5 rounded-full bg-blue-600" aria-hidden="true" />}
      {indicator === 'after' && <span className="pointer-events-none absolute -right-2 top-0 z-10 h-full w-1.5 rounded-full bg-blue-600" aria-hidden="true" />}

      <div className="relative aspect-video overflow-hidden bg-slate-100">
        <img
          src={url}
          alt={`Ảnh banner ở vị trí ${index + 1}`}
          className="absolute inset-0 h-full w-full object-cover"
          draggable={false}
          onLoad={(e) => onDim(url, { w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
        />
        <span className={cn('absolute left-2 top-2 rounded-md px-2 py-1 text-sm font-semibold shadow', index === 0 ? 'bg-blue-600 text-white' : 'bg-white/95 text-slate-800')}>
          {posLabel(index, count)}
        </span>
        {isDefault && <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/75 px-2 py-1 text-sm text-white">Ảnh mặc định</span>}
        {progress != null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 px-6">
            <span className="text-sm font-medium text-slate-800">Đang thay ảnh… {progress}%</span>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        {warn && (
          <p className="flex items-start gap-1.5 text-sm text-amber-700">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {warn}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            draggable={!disabled}
            onDragStart={dragHandlers.onDragStart}
            onDragEnd={dragHandlers.onDragEnd}
            onKeyDown={(e) => {
              if (disabled) return
              if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); if (index > 0) onMove(index - 1, true) }
              if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); if (index < count - 1) onMove(index + 1, true) }
            }}
            disabled={disabled}
            className="flex h-9 w-9 shrink-0 cursor-grab items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 active:cursor-grabbing"
            aria-label={`Kéo để đổi vị trí ảnh ${index + 1}. Dùng phím mũi tên để chuyển lên hoặc xuống.`}
            title={viewOnly || 'Kéo để sắp xếp (hoặc bấm vào rồi dùng phím mũi tên)'}
          >
            <GripVertical className="h-5 w-5" />
          </button>
          <label className="sr-only" htmlFor={`hb-pos-${index}`}>Chuyển ảnh sang vị trí</label>
          <select
            id={`hb-pos-${index}`}
            value={index}
            disabled={disabled || count < 2}
            title={viewOnly || 'Chuyển nhanh sang vị trí khác'}
            onChange={(e) => onMove(Number(e.target.value))}
            className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {Array.from({ length: count }).map((_, i) => (
              <option key={i} value={i}>{i === index ? `Đang ở vị trí ${i + 1}` : `Chuyển sang vị trí ${i + 1}`}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <input
            ref={replaceRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onReplace(f) }}
          />
          <Button
            variant="outline"
            className="h-9 flex-1 text-sm"
            disabled={disabled}
            title={viewOnly || 'Chọn ảnh khác từ máy, giữ nguyên vị trí'}
            onClick={() => replaceRef.current?.click()}
          >
            <RefreshCw className="mr-1.5 h-4 w-4" /> Thay ảnh
          </Button>
          <Button
            variant="outline"
            className="h-9 border-red-200 text-sm text-red-700 hover:bg-red-50 hover:text-red-800"
            disabled={disabled || onlyOne}
            title={viewOnly || (onlyOne ? 'Banner cần ít nhất 1 ảnh' : 'Xóa ảnh này khỏi banner')}
            onClick={onDelete}
          >
            <Trash2 className="mr-1.5 h-4 w-4" /> Xóa
          </Button>
        </div>
        {onlyOne && canEdit && <p className="text-sm text-slate-500">Banner cần ít nhất 1 ảnh.</p>}
      </div>
    </div>
  )
}

// Thẻ tạm cho ảnh đang tải lên
function UploadingCard({ name, progress }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50">
      <div className="flex aspect-video flex-col items-center justify-center gap-3 px-6">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        <span className="text-sm font-medium text-slate-800">Đang tải ảnh lên… {progress}%</span>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <p className="truncate px-3 pb-3 text-sm text-slate-600">{name}</p>
    </div>
  )
}

function Skeleton() {
  return (
    <Card className="p-5" aria-busy="true" aria-label="Đang tải ảnh banner">
      <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
      <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-slate-100" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-4">
          <div className="h-36 animate-pulse rounded-xl bg-slate-100" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border">
                <div className="aspect-video animate-pulse bg-slate-200" />
                <div className="space-y-2 p-3"><div className="h-9 animate-pulse rounded bg-slate-100" /><div className="h-9 animate-pulse rounded bg-slate-100" /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto h-[520px] w-[280px] animate-pulse rounded-[2.25rem] bg-slate-200" />
      </div>
    </Card>
  )
}

// ============================================================
export default function HeroBannerManager() {
  const queryClient = useQueryClient()
  const site = useSiteInfo()
  const q = useQuery({
    queryKey: ['hero-images'],
    queryFn: () => api.get('/api/hero-images').then((r) => r.data),
    staleTime: 30 * 1000,
  })

  const [list, setList] = useState([])
  const [dims, setDims] = useState({})
  const [insertAt, setInsertAt] = useState(null) // vị trí 0-based; null = cuối
  const [uploading, setUploading] = useState(null) // { at, names: [], progress }
  const [replacing, setReplacing] = useState(null) // { url, progress }
  const [working, setWorking] = useState(false) // sắp xếp / xóa / về mặc định
  const [confirm, setConfirm] = useState(null) // { type: 'delete', url, index } | { type: 'reset' }
  const [dragFrom, setDragFrom] = useState(null)
  const [dropAt, setDropAt] = useState(null) // chỉ số chèn 0..n
  const [zoneOver, setZoneOver] = useState(false)
  const [announce, setAnnounce] = useState('')
  const fileRef = useRef(null)

  const data = q.data
  useEffect(() => { if (data?.images) setList(data.images) }, [data])

  const max = data?.max ?? 12
  const canEdit = Boolean(data?.canEdit)
  const isDefault = Boolean(data?.isDefault)
  const n = list.length
  const full = n >= max
  const locked = Boolean(uploading || replacing || working)
  const insertIndex = insertAt == null || insertAt > n ? n : insertAt

  const onDim = useCallback((url, d) => setDims((m) => (m[url] ? m : { ...m, [url]: d })), [])

  const applyState = (st) => {
    queryClient.setQueryData(['hero-images'], st)
    queryClient.invalidateQueries({ queryKey: ['public-site-info'] })
    setList(st.images)
  }

  // ---- Thêm ảnh ----
  const addFiles = async (fileList, at) => {
    const files = [...fileList]
    if (!files.length || !canEdit || locked) return
    if (full) { toast.error(`Đã đủ ${max} ảnh — xóa bớt để thêm ảnh mới.`); return }
    for (const f of files) {
      const msg = checkFile(f)
      if (msg) { toast.error(msg); return }
    }
    if (n + files.length > max) {
      toast.error(`Chỉ còn chỗ cho ${max - n} ảnh (tối đa ${max}). Hãy chọn ít ảnh hơn.`)
      return
    }
    const pos = Math.max(0, Math.min(at ?? n, n))
    setUploading({ at: pos, names: files.map((f) => f.name), progress: 0 })
    try {
      const fd = new FormData()
      for (const f of files) fd.append('images', await shrinkImage(f), f.name.replace(/\.\w+$/, '') + '.jpg')
      fd.append('position', String(pos + 1))
      const r = await api.post('/api/hero-images', fd, {
        onUploadProgress: (e) => e.total && setUploading((u) => u && { ...u, progress: Math.min(99, Math.round((e.loaded / e.total) * 100)) }),
      })
      applyState(r.data)
      setInsertAt(null)
      const what = files.length > 1 ? `${files.length} ảnh vào vị trí ${pos + 1}–${pos + files.length}` : `ảnh vào vị trí ${pos + 1}`
      toast.success(`Đã thêm ${what} — ${SEEN_HINT}`)
    } catch (err) {
      toast.error(errorText(err, 'Không thêm được ảnh. Vui lòng thử lại.'))
    } finally {
      setUploading(null)
    }
  }

  // ---- Thay ảnh ----
  const replace = async (url, index, file) => {
    const msg = checkFile(file)
    if (msg) { toast.error(msg); return }
    setReplacing({ url, progress: 0 })
    try {
      const fd = new FormData()
      fd.append('image', await shrinkImage(file), 'anh.jpg')
      fd.append('url', url)
      const r = await api.put('/api/hero-images/replace', fd, {
        onUploadProgress: (e) => e.total && setReplacing((s) => s && { ...s, progress: Math.min(99, Math.round((e.loaded / e.total) * 100)) }),
      })
      applyState(r.data)
      toast.success(`Đã thay ảnh ở vị trí ${index + 1} — ${SEEN_HINT}`)
    } catch (err) {
      toast.error(errorText(err, 'Không thay được ảnh. Vui lòng thử lại.'))
      if (err?.response?.status === 409) q.refetch()
    } finally {
      setReplacing(null)
    }
  }

  // ---- Đổi vị trí ----
  const move = async (from, to, viaKeyboard = false) => {
    if (from === to || to < 0 || to >= n || locked) return
    const next = [...list]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    const prev = list
    setList(next) // hiển thị ngay, lỗi thì trả lại
    setWorking(true)
    try {
      const r = await api.put('/api/hero-images/order', { images: next })
      applyState(r.data)
      const text = `Đã chuyển ảnh sang vị trí ${to + 1} — ${SEEN_HINT}`
      if (viaKeyboard) setAnnounce(text)
      toast.success(text)
      if (viaKeyboard) {
        // giữ con trỏ bàn phím ở tay nắm của ảnh vừa chuyển
        requestAnimationFrame(() => document.querySelector(`[data-banner-index="${to}"] button[draggable]`)?.focus())
      }
    } catch (err) {
      setList(prev)
      toast.error(errorText(err, 'Không đổi được vị trí. Vui lòng thử lại.'))
      if (err?.response?.status === 409) q.refetch()
    } finally {
      setWorking(false)
    }
  }

  // ---- Xóa / về mặc định ----
  const doConfirm = async () => {
    if (!confirm) return
    setWorking(true)
    try {
      if (confirm.type === 'delete') {
        const r = await api.delete('/api/hero-images', { data: { url: confirm.url } })
        applyState(r.data)
        toast.success(`Đã xóa ảnh ở vị trí ${confirm.index + 1} — ${SEEN_HINT}`)
      } else {
        const r = await api.post('/api/hero-images/reset')
        applyState(r.data)
        toast.success(`Đã chuyển về bộ ảnh mặc định — ${SEEN_HINT}`)
      }
      setConfirm(null)
    } catch (err) {
      toast.error(errorText(err, 'Không thực hiện được. Vui lòng thử lại.'))
      if (err?.response?.status === 409) { setConfirm(null); q.refetch() }
    } finally {
      setWorking(false)
    }
  }

  // ---- Kéo thả: ảnh từ máy vào vùng thêm / vào giữa hai thẻ; thẻ ảnh để sắp xếp ----
  const isFileDrag = (e) => [...(e.dataTransfer?.types || [])].includes('Files')
  const cardDrag = (index) => ({
    isDragging: dragFrom === index,
    onDragStart: (e) => {
      setDragFrom(index)
      e.dataTransfer.effectAllowed = 'move'
      e.dataTransfer.setData('text/plain', String(index))
    },
    onDragEnd: () => { setDragFrom(null); setDropAt(null) },
    onDragOver: (e) => {
      if (!canEdit || locked) return
      const files = isFileDrag(e)
      if (!files && dragFrom == null) return
      if (files && full) return
      e.preventDefault()
      e.dataTransfer.dropEffect = files ? 'copy' : 'move'
      const r = e.currentTarget.getBoundingClientRect()
      const at = e.clientX < r.left + r.width / 2 ? index : index + 1
      if (at !== dropAt) setDropAt(at)
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setDropAt((d) => (d === index || d === index + 1 ? null : d))
    },
    onDrop: (e) => {
      e.preventDefault()
      const at = dropAt ?? index
      setDropAt(null)
      if (isFileDrag(e)) { addFiles(e.dataTransfer.files, at); return }
      if (dragFrom != null) {
        const to = at > dragFrom ? at - 1 : at
        setDragFrom(null)
        move(dragFrom, to)
      }
    },
  })
  const indicatorFor = (index) => {
    if (dropAt == null) return null
    if (dragFrom != null && (dropAt === dragFrom || dropAt === dragFrom + 1)) return null // không đổi chỗ
    if (dropAt === index) return 'before'
    if (dropAt === index + 1 && index === n - 1) return 'after'
    return null
  }

  const positionOptions = useMemo(
    () => Array.from({ length: n + 1 }).map((_, i) => ({
      value: i,
      label: i === 0 ? 'Vị trí 1 (hiện đầu tiên)' : i === n ? `Vị trí ${i + 1} (cuối cùng)` : `Vị trí ${i + 1}`,
    })),
    [n],
  )

  if (q.isLoading) return <Skeleton />
  if (q.isError) {
    return (
      <Card className="p-5">
        <h2 className="text-lg font-semibold">Ảnh banner Trang chủ</h2>
        <p className="mt-2 text-sm text-red-700">{errorText(q.error, 'Không tải được ảnh banner.')}</p>
        <Button variant="outline" className="mt-3 h-9 text-sm" onClick={() => q.refetch()}>Thử lại</Button>
      </Card>
    )
  }

  // Ghép thẻ tạm "đang tải lên" vào đúng vị trí trong lưới
  const cells = list.map((url, i) => ({ kind: 'img', url, i }))
  if (uploading) cells.splice(uploading.at, 0, ...uploading.names.map((name, k) => ({ kind: 'up', name, k })))

  return (
    <Card className="p-5">
      <span className="sr-only" aria-live="polite">{announce}</span>

      {/* Đầu khung */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Images className="h-5 w-5 text-[#3E6B10]" /> Ảnh banner Trang chủ
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-medium text-slate-700">{n}/{max} ảnh</span>
            {isDefault ? (
              <span className="rounded-full bg-[#F1F8E4] px-2.5 py-0.5 text-sm font-medium text-[#2C4E0A]">Đang dùng bộ ảnh mặc định</span>
            ) : (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-sm font-medium text-amber-800">Đã tùy chỉnh</span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Ảnh chạy lần lượt theo số vị trí, mỗi ảnh 5 giây. Vị trí 1 hiện đầu tiên. Mọi thay đổi được lưu ngay — người dân
            thấy khi mở lại Trang chủ Mini App.
          </p>
        </div>
        {!isDefault && (
          <Button
            variant="outline"
            className="h-9 text-sm text-red-700 hover:bg-red-50 hover:text-red-800"
            disabled={!canEdit || locked}
            title={!canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined}
            onClick={() => setConfirm({ type: 'reset' })}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" /> Dùng bộ ảnh mặc định
          </Button>
        )}
      </div>

      {!canEdit && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          Tài khoản Nhân viên chỉ được xem ảnh banner. Muốn thay đổi, vui lòng liên hệ cán bộ phụ trách hoặc quản trị viên.
        </p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          {/* Vùng thêm ảnh */}
          <div
            onDragOver={(e) => { if (canEdit && !locked && !full && isFileDrag(e)) { e.preventDefault(); setZoneOver(true) } }}
            onDragLeave={() => setZoneOver(false)}
            onDrop={(e) => { e.preventDefault(); setZoneOver(false); if (isFileDrag(e)) addFiles(e.dataTransfer.files, insertIndex) }}
            className={cn(
              'rounded-xl border-2 border-dashed p-5 transition-colors',
              zoneOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/60',
              (full || !canEdit) && 'opacity-60',
            )}
          >
            {full ? (
              <p className="flex items-center justify-center gap-2 py-4 text-center text-sm font-medium text-slate-700">
                <Info className="h-4 w-4" /> Đã đủ {max} ảnh — xóa bớt để thêm ảnh mới.
              </p>
            ) : (
              <div className="flex flex-col items-center gap-4 text-center xl:flex-row xl:text-left">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
                  <Upload className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-slate-900">Kéo thả ảnh vào đây để thêm</p>
                  <p className="text-sm text-slate-600">
                    Nhận ảnh JPG, PNG, WEBP, tối đa 8MB mỗi ảnh. Có thể chọn nhiều ảnh một lúc. Nên dùng ảnh ngang
                    (tỉ lệ 4:3 hoặc 16:9) — ảnh được tự thu nhỏ trước khi lưu.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-center xl:w-60 xl:flex-col xl:items-stretch">
                  <label className="sr-only" htmlFor="hb-insert">Thêm vào vị trí</label>
                  <select
                    id="hb-insert"
                    value={insertIndex}
                    disabled={!canEdit || locked}
                    onChange={(e) => setInsertAt(Number(e.target.value))}
                    className="h-10 rounded-md border border-input bg-white px-2 text-sm disabled:opacity-50"
                    title="Thêm vào vị trí"
                  >
                    {positionOptions.map((o) => <option key={o.value} value={o.value}>Thêm vào {o.label.charAt(0).toLowerCase() + o.label.slice(1)}</option>)}
                  </select>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => { const fs = e.target.files; addFiles(fs ? [...fs] : [], insertIndex); e.target.value = '' }}
                  />
                  <Button
                    className="h-10 text-sm"
                    disabled={!canEdit || locked}
                    title={!canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined}
                    onClick={() => fileRef.current?.click()}
                  >
                    {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImagePlus className="mr-2 h-4 w-4" />}
                    Chọn ảnh từ máy
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Lưới thẻ ảnh */}
          <div>
            {canEdit && n > 1 && (
              <p className="mb-2 text-sm text-slate-500">
                Kéo tay nắm <GripVertical className="inline h-4 w-4 align-text-bottom" /> để sắp xếp, hoặc kéo ảnh từ máy thả vào giữa hai ảnh để chèn đúng chỗ.
              </p>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {cells.map((c) =>
                c.kind === 'up' ? (
                  <UploadingCard key={`up-${c.k}`} name={c.name} progress={uploading.progress} />
                ) : (
                  <BannerCard
                    key={c.url}
                    url={c.url}
                    index={c.i}
                    count={n}
                    dim={dims[c.url]}
                    onDim={onDim}
                    canEdit={canEdit}
                    locked={locked}
                    isDefault={isDefault}
                    progress={replacing?.url === c.url ? replacing.progress : null}
                    onMove={(to, kb) => move(c.i, to, kb)}
                    onReplace={(file) => replace(c.url, c.i, file)}
                    onDelete={() => setConfirm({ type: 'delete', url: c.url, index: c.i })}
                    dragHandlers={cardDrag(c.i)}
                    indicator={indicatorFor(c.i)}
                  />
                ),
              )}
            </div>
          </div>
        </div>

        {/* Xem trước như trên điện thoại */}
        <div className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-4">
            <p className="mb-2 text-center text-sm font-medium text-slate-700">Xem trước trên điện thoại</p>
            <PhonePreview images={list} site={site} />
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirm?.type === 'delete'}
        title={confirm?.type === 'delete' ? `Xóa ảnh ở vị trí ${confirm.index + 1} khỏi banner?` : ''}
        image={confirm?.url}
        confirmText="Xóa ảnh"
        busy={working}
        onCancel={() => setConfirm(null)}
        onConfirm={doConfirm}
      >
        Ảnh sẽ không còn chạy trên Trang chủ Mini App. Các ảnh phía sau được dồn lên một vị trí.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm?.type === 'reset'}
        title="Dùng lại bộ ảnh mặc định?"
        confirmText="Dùng bộ ảnh mặc định"
        busy={working}
        onCancel={() => setConfirm(null)}
        onConfirm={doConfirm}
      >
        Banner sẽ quay về bộ {data?.defaultCount || ''} ảnh mặc định. {n} ảnh đang dùng sẽ bị gỡ, ảnh bạn đã tải lên sẽ bị xóa.
      </ConfirmDialog>
    </Card>
  )
}
