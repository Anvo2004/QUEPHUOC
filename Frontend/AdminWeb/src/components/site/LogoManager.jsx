import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BadgeCheck, Circle, ImagePlus, Link2, Link2Off, Loader2, Lock, RotateCcw, Save, Square, TriangleAlert, Upload, X,
} from 'lucide-react'
import { toast } from 'sonner'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSiteInfo } from '@/lib/useSiteInfo'
import { cn } from '@/lib/utils'

// ============================================================
// Khung "Logo MiniApp" (trang Nội dung MiniApp) — thay logo của xã trên MiniApp, chỉnh
// chiều rộng / chiều cao, chọn khung tròn hoặc giữ nguyên hình, xem mô phỏng trước khi
// lưu. API: Backend/src/routes/siteLogo.js. MiniApp vẽ logo ở components/site-logo.jsx —
// khung mô phỏng bên phải tính kích thước đúng như vậy, vẽ đúng px thật.
//
// Khác ảnh banner (lưu ngay từng thao tác): ở đây chọn ảnh + chỉnh kích thước chỉ là XEM
// TRƯỚC, bấm "Lưu và áp dụng" mới gửi lên. Tài khoản Nhân viên (staff) chỉ được xem.
// Chữ trên giao diện: tiếng Việt, không thuật ngữ kỹ thuật; chữ ≥ 14px, nút cao ≥ 36px.
// ============================================================

const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']
const FALLBACK = { width: 60, height: 60, shape: 'round' }
const FALLBACK_LIMITS = { min: 32, max: 120 }
const CARD_HEIGHT = 56
const CARD_MAX_WIDTH = 112
const SEEN_HINT = 'người dân thấy khi mở lại Mini App'

function errorText(err, fallback) {
  if (err?.response?.data?.error) return err.response.data.error
  if (err?.request && !err.response) return 'Mất kết nối mạng. Kiểm tra lại Internet rồi thử lại.'
  return fallback
}

function checkFile(file) {
  const okType = TYPES.includes(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name || '')
  if (!okType) return `Tệp "${file.name}" không phải ảnh PNG, JPG hoặc WEBP. Hãy chọn tệp ảnh khác.`
  if (file.size > MAX_BYTES) return `Ảnh "${file.name}" lớn hơn 5MB. Hãy chọn ảnh nhỏ hơn.`
  return ''
}

const clamp = (n, { min, max }) => Math.min(max, Math.max(min, Math.round(n)))

// Đổi 1 cạnh, giữ đúng tỉ lệ ảnh (rộng / cao), không vượt giới hạn.
function fitRatio(changed, value, ratio, limits) {
  if (changed === 'width') {
    let w = clamp(value, limits)
    let h = clamp(w / ratio, limits)
    if (Math.abs(h - w / ratio) > 0.5) w = clamp(h * ratio, limits) // chạm giới hạn chiều cao
    return { width: w, height: h }
  }
  let h = clamp(value, limits)
  let w = clamp(h * ratio, limits)
  if (Math.abs(w - h * ratio) > 0.5) h = clamp(w / ratio, limits)
  return { width: w, height: h }
}

// Kích thước logo trên thẻ Liên hệ / Công dân — giống MiniApp/src/components/site-logo.jsx.
function cardSize(w, h) {
  let width = Math.round((CARD_HEIGHT * w) / h)
  let height = CARD_HEIGHT
  if (width > CARD_MAX_WIDTH) {
    width = CARD_MAX_WIDTH
    height = Math.round((CARD_MAX_WIDTH * h) / w)
  }
  return { width, height }
}

function LogoImg({ src, width, height, round, place }) {
  const home = place === 'home'
  return (
    <img
      src={src}
      alt=""
      width={width}
      height={height}
      style={{
        flex: `0 0 ${width}px`,
        width,
        height,
        objectFit: 'fill',
        borderRadius: round ? '50%' : 0,
        boxShadow: round
          ? home ? '0 0 0 3px rgba(255,255,255,.4), 0 10px 22px -6px rgba(5,25,60,.55)' : '0 8px 18px -6px rgba(40,70,10,.45)'
          : 'none',
        filter: round ? 'none' : home ? 'drop-shadow(0 6px 12px rgba(5,25,60,.45))' : 'drop-shadow(0 4px 8px rgba(40,70,10,.3))',
      }}
    />
  )
}

// ---------- Mô phỏng trên điện thoại (đúng px thật của MiniApp, màn rộng 375px) ----------
function PhonePreview({ src, width, height, round, site, heroImage }) {
  const card = cardSize(width, height)
  return (
    <div className="mx-auto w-[395px] max-w-full">
      <div className="overflow-hidden rounded-[2.25rem] border-[10px] border-slate-800 bg-slate-800 shadow-lg">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-[#F6F9F0]">
          {/* Đầu Trang chủ */}
          <div
            className="relative h-[230px] overflow-hidden px-5 pt-[22px]"
            style={{ background: 'linear-gradient(180deg,#124A94 0%,#1A6AB9 52%,#5AB3E8 100%)' }}
          >
            {heroImage && <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${heroImage}")` }} />}
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(180deg, rgba(9,45,100,.84) 0%, rgba(12,55,118,.8) 45%, rgba(14,62,128,.62) 72%, rgba(16,74,148,.12) 100%)' }}
            />
            <div className="relative flex items-center gap-[14px]">
              <LogoImg src={src} width={width} height={height} round={round} place="home" />
              <div className="flex min-w-0 flex-col gap-[5px]">
                <span className="text-[26px] font-extrabold leading-[1.15] tracking-[-0.5px] text-white">{site.title || 'Tên xã'}</span>
                <span className="flex items-center gap-2 text-[13px] font-medium leading-[1.4] text-[#DCEBFA]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#34D399]" aria-hidden="true" />
                  {[site.province, site.badge].filter(Boolean).join(' · ')}
                </span>
              </div>
            </div>
            <svg className="absolute bottom-0 left-0 h-5 w-full" viewBox="0 0 430 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 14 Q110 2 220 10 T430 6 V24 H0Z" fill="#F6F9F0" />
            </svg>
          </div>
          <p className="px-4 pt-3 text-center text-sm text-slate-500">Trang chủ · logo {width} × {height} px</p>

          {/* Thẻ Liên hệ */}
          <div className="mx-4 mt-3 rounded-2xl bg-white p-[18px] shadow-sm">
            <div className="flex items-center gap-[14px]">
              <LogoImg src={src} width={card.width} height={card.height} round={round} place="card" />
              <span className="text-base font-bold leading-[1.3] text-[#1c2a12]">{site.office || 'UBND xã'}</span>
            </div>
          </div>
          <p className="px-4 pb-5 pt-2 text-center text-sm text-slate-500">
            Thẻ Liên hệ, Công dân · logo {card.width} × {card.height} px
          </p>
        </div>
      </div>
    </div>
  )
}

function NumberSlider({ id, label, value, limits, disabled, onChange }) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">{label}</label>
        <span className="flex items-center gap-1.5">
          <input
            type="number"
            aria-label={`${label} (px)`}
            min={limits.min}
            max={limits.max}
            value={value}
            disabled={disabled}
            onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value), false)}
            onBlur={(e) => onChange(Number(e.target.value) || limits.min, true)}
            className="h-9 w-20 rounded-md border border-input bg-white px-2 text-right text-sm tabular-nums disabled:opacity-50"
          />
          <span className="text-sm text-slate-600">px</span>
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={limits.min}
        max={limits.max}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value), true)}
        className="mt-2 w-full accent-[#3E6B10] disabled:opacity-50"
      />
      <div className="flex justify-between text-sm text-slate-500">
        <span>{limits.min} px</span>
        <span>{limits.max} px</span>
      </div>
    </div>
  )
}

function ConfirmReset({ open, busy, onCancel, onConfirm }) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="lg-reset-title">
      <button type="button" aria-label="Đóng" className="absolute inset-0 bg-slate-900/50" onClick={() => !busy && onCancel()} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h3 id="lg-reset-title" className="text-lg font-semibold text-slate-900">Dùng lại logo mặc định?</h3>
        <p className="mt-1 text-sm text-slate-600">
          Mini App quay về logo có sẵn, cỡ 60 × 60 px, khung tròn. Logo bạn đã tải lên sẽ bị xóa.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} variant="outline" className="h-10 text-sm" onClick={onCancel} disabled={busy}>Hủy</Button>
          <Button variant="destructive" className="h-10 text-sm" onClick={onConfirm} disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Dùng logo mặc định
          </Button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
export default function LogoManager() {
  const queryClient = useQueryClient()
  const site = useSiteInfo()
  const q = useQuery({
    queryKey: ['site-logo'],
    queryFn: () => api.get('/api/site-logo').then((r) => r.data),
    staleTime: 30 * 1000,
  })
  const hero = useQuery({
    queryKey: ['hero-images'],
    queryFn: () => api.get('/api/hero-images').then((r) => r.data),
    staleTime: 30 * 1000,
  })

  const data = q.data
  const limits = data?.limits || FALLBACK_LIMITS
  const defaults = data?.defaults || FALLBACK
  const canEdit = Boolean(data?.canEdit)

  const [pending, setPending] = useState(null) // { file, url } — ảnh mới chọn, chưa lưu
  const [size, setSize] = useState(FALLBACK) // { width, height, shape } đang chỉnh
  const [lock, setLock] = useState(true)
  const [natural, setNatural] = useState(null) // { w, h } của ảnh đang xem
  const [saving, setSaving] = useState(null) // null | số % tải lên
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [zoneOver, setZoneOver] = useState(false)
  const fileRef = useRef(null)
  const lockDecided = useRef(false)

  // Đồng bộ với dữ liệu đã lưu
  useEffect(() => {
    if (!data) return
    setSize({ width: data.width, height: data.height, shape: data.shape })
    lockDecided.current = false
  }, [data])

  useEffect(() => () => pending && URL.revokeObjectURL(pending.url), [pending])

  const src = pending?.url || data?.logoUrl || ''
  const ratio = natural ? natural.w / natural.h : 1

  // Đọc kích thước gốc của ảnh đang xem (ảnh mới chọn hoặc logo đang dùng).
  useEffect(() => {
    if (!src) return undefined
    let alive = true
    const img = new Image()
    img.onload = () => alive && setNatural({ w: img.naturalWidth, h: img.naturalHeight })
    img.src = src
    return () => { alive = false }
  }, [src])

  // Lần đầu biết kích thước gốc của logo đang dùng: khoá tỉ lệ nếu logo đang lưu đúng tỉ lệ ảnh.
  useEffect(() => {
    if (!natural || !data || pending || lockDecided.current) return
    lockDecided.current = true
    setLock(Math.abs(data.width / data.height - natural.w / natural.h) < 0.04)
  }, [natural, data, pending])

  // Chọn ảnh mới: giữ chiều rộng đang có, tính lại chiều cao theo tỉ lệ ảnh mới.
  useEffect(() => {
    if (!pending || !natural) return
    setLock(true)
    setSize((s) => ({ ...s, ...fitRatio('width', s.width, natural.w / natural.h, limits) }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, natural])

  const pickFile = (file) => {
    if (!file || !canEdit || saving != null) return
    const msg = checkFile(file)
    if (msg) { toast.error(msg); return }
    setNatural(null)
    setPending({ file, url: URL.createObjectURL(file) })
  }

  const changeSide = (side, value, commit) => {
    if (!Number.isFinite(value)) return
    // Đang gõ số: chỉ áp dụng ngay khi số đã nằm trong giới hạn, ngoài giới hạn thì chờ rời ô mới ép lại.
    if (!commit && (value < limits.min || value > limits.max)) {
      setSize((s) => ({ ...s, [side]: value }))
      return
    }
    setSize((s) => (lock ? { ...s, ...fitRatio(side, value, ratio, limits) } : { ...s, [side]: clamp(value, limits) }))
  }

  const toggleLock = () => {
    const next = !lock
    setLock(next)
    if (next) setSize((s) => ({ ...s, ...fitRatio('width', s.width, ratio, limits) }))
  }

  const valid = [size.width, size.height].every((n) => Number.isFinite(n) && n >= limits.min && n <= limits.max)
  const dirty = Boolean(pending) || (data && (size.width !== data.width || size.height !== data.height || size.shape !== data.shape))
  const stretched = natural && Math.abs(size.width / size.height - ratio) / ratio > 0.03
  const notSquare = natural && Math.abs(ratio - 1) > 0.08
  const oval = size.shape === 'round' && size.width !== size.height

  const applyState = (st) => {
    queryClient.setQueryData(['site-logo'], st)
    queryClient.invalidateQueries({ queryKey: ['public-site-info'] })
    queryClient.invalidateQueries({ queryKey: ['site-info'] })
  }

  const save = async () => {
    if (!dirty || !valid || !canEdit) return
    setSaving(0)
    try {
      let r
      if (pending) {
        const fd = new FormData()
        fd.append('image', pending.file, pending.file.name)
        fd.append('width', String(size.width))
        fd.append('height', String(size.height))
        fd.append('shape', size.shape)
        r = await api.post('/api/site-logo', fd, {
          onUploadProgress: (e) => e.total && setSaving(Math.min(99, Math.round((e.loaded / e.total) * 100))),
        })
      } else {
        r = await api.put('/api/site-logo/size', size)
      }
      setPending(null)
      applyState(r.data)
      toast.success(`Đã lưu logo — ${SEEN_HINT}`)
    } catch (err) {
      toast.error(errorText(err, 'Không lưu được logo. Vui lòng thử lại.'))
    } finally {
      setSaving(null)
    }
  }

  const cancel = () => {
    setPending(null)
    if (data) setSize({ width: data.width, height: data.height, shape: data.shape })
    lockDecided.current = false
    setNatural(null)
  }

  const doReset = async () => {
    setResetting(true)
    try {
      const r = await api.post('/api/site-logo/reset')
      setPending(null)
      applyState(r.data)
      setConfirmReset(false)
      toast.success(`Đã chuyển về logo mặc định — ${SEEN_HINT}`)
    } catch (err) {
      toast.error(errorText(err, 'Không thực hiện được. Vui lòng thử lại.'))
    } finally {
      setResetting(false)
    }
  }

  const heroImage = useMemo(() => hero.data?.images?.[0] || '', [hero.data])
  const busy = saving != null || resetting
  const disabled = !canEdit || busy

  if (q.isLoading) {
    return (
      <Card className="p-5" aria-busy="true" aria-label="Đang tải logo">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_395px]">
          <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
          <div className="mx-auto h-[480px] w-[395px] max-w-full animate-pulse rounded-[2.25rem] bg-slate-200" />
        </div>
      </Card>
    )
  }
  if (q.isError) {
    return (
      <Card className="p-5">
        <h2 className="text-lg font-semibold">Logo MiniApp</h2>
        <p className="mt-2 text-sm text-red-700">{errorText(q.error, 'Không tải được logo.')}</p>
        <Button variant="outline" className="mt-3 h-9 text-sm" onClick={() => q.refetch()}>Thử lại</Button>
      </Card>
    )
  }

  return (
    <Card className="p-5">
      {/* Đầu khung */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <BadgeCheck className="h-5 w-5 text-[#3E6B10]" /> Logo MiniApp
            </h2>
            {data.isDefault ? (
              <span className="rounded-full bg-[#F1F8E4] px-2.5 py-0.5 text-sm font-medium text-[#2C4E0A]">Đang dùng logo mặc định</span>
            ) : (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-sm font-medium text-amber-800">Đã tùy chỉnh</span>
            )}
            {dirty && <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-sm font-medium text-blue-800">Có thay đổi chưa lưu</span>}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Logo hiện ở đầu Trang chủ, thẻ Liên hệ và tab Công dân. Chọn ảnh, chỉnh kích thước rồi xem mô phỏng bên phải —
            bấm <b>Lưu và áp dụng</b> thì Mini App mới đổi.
          </p>
        </div>
        {!data.isDefault && (
          <Button
            variant="outline"
            className="h-9 text-sm text-red-700 hover:bg-red-50 hover:text-red-800"
            disabled={disabled}
            title={!canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined}
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" /> Dùng logo mặc định
          </Button>
        )}
      </div>

      {!canEdit && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          Tài khoản Nhân viên chỉ được xem logo. Muốn thay đổi, vui lòng liên hệ cán bộ phụ trách hoặc quản trị viên.
        </p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_395px]">
        <div className="order-2 min-w-0 space-y-5 lg:order-1">
          {/* 1. Ảnh logo */}
          <section
            onDragOver={(e) => { if (!disabled && [...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); setZoneOver(true) } }}
            onDragLeave={() => setZoneOver(false)}
            onDrop={(e) => { e.preventDefault(); setZoneOver(false); pickFile(e.dataTransfer.files?.[0]) }}
            className={cn('rounded-xl border-2 border-dashed p-4 transition-colors', zoneOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/60')}
          >
            <h3 className="text-base font-semibold text-slate-900">1. Ảnh logo</h3>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
              {/* Nền ô cờ để thấy phần trong suốt của logo */}
              <div
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border border-slate-200"
                style={{ background: 'repeating-conic-gradient(#e2e8f0 0% 25%, #fff 0% 50%) 50% / 16px 16px' }}
              >
                {src && <img src={src} alt="Logo đang xem" className="max-h-24 max-w-24 object-contain" />}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  {pending ? <>Ảnh mới: <span className="break-all">{pending.file.name}</span> (chưa lưu)</> : data.isDefault ? 'Đang dùng logo mặc định' : 'Đang dùng logo đã tải lên'}
                  {natural && <span className="font-normal text-slate-500"> · ảnh gốc {natural.w} × {natural.h} px</span>}
                </p>
                <p className="text-sm text-slate-600">
                  Kéo thả ảnh vào khung này, hoặc bấm chọn. Nhận PNG, JPG, WEBP tối đa 5MB. Nên dùng ảnh PNG nền trong suốt,
                  hình vuông, từ 256 × 256 px trở lên.
                </p>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; pickFile(f) }}
                  />
                  <Button className="h-10 text-sm" disabled={disabled} title={!canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined} onClick={() => fileRef.current?.click()}>
                    {pending ? <Upload className="mr-2 h-4 w-4" /> : <ImagePlus className="mr-2 h-4 w-4" />}
                    {pending ? 'Chọn ảnh khác' : 'Chọn ảnh logo từ máy'}
                  </Button>
                  {pending && (
                    <Button variant="outline" className="h-10 text-sm" disabled={busy} onClick={cancel}>
                      <X className="mr-1.5 h-4 w-4" /> Bỏ ảnh mới
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 2. Kích thước */}
          <section className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">2. Kích thước ở đầu Trang chủ</h3>
              <Button
                variant="outline"
                className="h-9 text-sm"
                disabled={disabled}
                aria-pressed={lock}
                onClick={toggleLock}
                title={lock ? 'Đang giữ đúng tỉ lệ ảnh — bấm để chỉnh riêng từng chiều' : 'Bấm để giữ đúng tỉ lệ ảnh'}
              >
                {lock ? <Link2 className="mr-1.5 h-4 w-4" /> : <Link2Off className="mr-1.5 h-4 w-4" />}
                {lock ? 'Đang giữ tỉ lệ ảnh' : 'Chỉnh riêng từng chiều'}
              </Button>
            </div>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <NumberSlider id="lg-w" label="Chiều rộng" value={size.width} limits={limits} disabled={disabled} onChange={(v, c) => changeSide('width', v, c)} />
              <NumberSlider id="lg-h" label="Chiều cao" value={size.height} limits={limits} disabled={disabled} onChange={(v, c) => changeSide('height', v, c)} />
            </div>
            {!valid && <p className="mt-2 text-sm text-red-700">Chiều rộng và chiều cao phải từ {limits.min} đến {limits.max} px.</p>}
            {stretched && (
              <p className="mt-3 flex items-start gap-1.5 text-sm text-amber-700">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                Logo đang bị kéo giãn so với ảnh gốc. Bấm "Chỉnh riêng từng chiều" để bật lại "Giữ tỉ lệ ảnh" nếu muốn logo không méo.
              </p>
            )}
            <p className="mt-3 text-sm text-slate-500">
              Thẻ Liên hệ và tab Công dân dùng cùng tỉ lệ, cao {CARD_HEIGHT} px. Mặc định {defaults.width} × {defaults.height} px.
            </p>
          </section>

          {/* 3. Kiểu khung */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="text-base font-semibold text-slate-900">3. Kiểu khung</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Kiểu khung logo">
              {[
                { value: 'round', icon: Circle, title: 'Khung tròn', desc: 'Bo tròn, có viền sáng như hiện tại' },
                { value: 'free', icon: Square, title: 'Giữ nguyên hình', desc: 'Không cắt — hợp với logo không tròn' },
              ].map((o) => {
                const on = size.shape === o.value
                const Icon = o.icon
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={disabled}
                    onClick={() => setSize((s) => ({ ...s, shape: o.value }))}
                    className={cn(
                      'flex min-h-[56px] items-start gap-3 rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                      on ? 'border-[#3E6B10] bg-[#F1F8E4]' : 'border-slate-200 hover:bg-slate-50',
                    )}
                  >
                    <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', on ? 'text-[#3E6B10]' : 'text-slate-500')} />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{o.title}</span>
                      <span className="block text-sm text-slate-600">{o.desc}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            {size.shape === 'round' && (oval || notSquare) && (
              <p className="mt-3 flex items-start gap-1.5 text-sm text-amber-700">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                {oval
                  ? 'Chiều rộng khác chiều cao nên khung tròn sẽ thành hình bầu dục. Chọn "Giữ nguyên hình" nếu logo không tròn.'
                  : 'Ảnh không vuông — khung tròn sẽ cắt bớt các góc của logo.'}
              </p>
            )}
          </section>

          {/* Lưu */}
          <div className="flex flex-wrap items-center gap-2">
            <Button className="h-10 text-sm" disabled={disabled || !dirty || !valid} onClick={save} title={!canEdit ? 'Tài khoản Nhân viên chỉ được xem' : undefined}>
              {saving != null ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              {saving != null ? (pending ? `Đang lưu… ${saving}%` : 'Đang lưu…') : 'Lưu và áp dụng'}
            </Button>
            <Button variant="outline" className="h-10 text-sm" disabled={busy || !dirty} onClick={cancel}>Hủy thay đổi</Button>
            <Button
              variant="ghost"
              className="h-10 text-sm"
              disabled={disabled || (size.width === defaults.width && size.height === defaults.height && size.shape === defaults.shape)}
              onClick={() => { setLock(true); setSize({ width: defaults.width, height: defaults.height, shape: defaults.shape }) }}
            >
              Về kích thước mặc định
            </Button>
          </div>
        </div>

        {/* Mô phỏng */}
        <div className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-4">
            <p className="mb-2 text-center text-sm font-medium text-slate-700">
              Mô phỏng trên Mini App {dirty ? '(sau khi lưu)' : '(đang dùng)'}
            </p>
            {src && valid && (
              <PhonePreview src={src} width={size.width} height={size.height} round={size.shape === 'round'} site={site} heroImage={heroImage} />
            )}
          </div>
        </div>
      </div>

      <ConfirmReset open={confirmReset} busy={resetting} onCancel={() => setConfirmReset(false)} onConfirm={doReset} />
    </Card>
  )
}
