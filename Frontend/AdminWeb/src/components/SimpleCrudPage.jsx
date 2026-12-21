import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Loader2, X } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

// Trang thêm/sửa/xoá dùng chung cho các danh sách đơn giản mà MiniApp hiển thị
// (Thôn xóm, Thông báo...). Mỗi trang chỉ khai báo endpoint + danh sách trường,
// không phải viết lại form/bảng. API phải theo chuẩn: GET → { items }, POST, PUT /:id,
// DELETE /:id (xem Backend/src/routes/villages.js, notices.js).
//
// fields: [{ key, label, type: 'text'|'number'|'area'|'date'|'select', options, required,
//   placeholder, wide, table }]
//   table: true → hiện thành cột trong bảng. select: options = [{ value, label }].
//   date: lưu ISO, ô nhập dạng yyyy-mm-dd, bảng hiện dd/mm/yyyy.

// Ngày lưu ISO (UTC) → yyyy-mm-dd theo giờ VN cho <input type="date">.
const toDateInput = (v) => {
  if (!v) return ''
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return ''
  return new Date(d.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10)
}
const fmtDate = (v) => {
  const s = toDateInput(v)
  return s ? s.split('-').reverse().join('/') : ''
}
const cellText = (field, value) => {
  if (value === '' || value == null) return ''
  if (field.type === 'date') return fmtDate(value)
  if (field.type === 'select') return field.options?.find((o) => o.value === value)?.label || String(value)
  return String(value)
}
export default function SimpleCrudPage({ title, icon: Icon, endpoint, queryKey, fields, itemName, emptyText, note }) {
  const queryClient = useQueryClient()
  const emptyForm = Object.fromEntries(
    fields.map((f) => [f.key, f.type === 'select' ? f.options?.[0]?.value ?? '' : ''])
  )
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)

  const { data, isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: () => api.get(endpoint).then((r) => r.data),
  })
  const items = data?.items ?? []
  const columns = fields.filter((f) => f.table)

  // Ô số để trống → null (không gửi chuỗi rỗng vào trường Number).
  const toPayload = (f) =>
    Object.fromEntries(
      fields.map((fd) => {
        const v = typeof f[fd.key] === 'string' ? f[fd.key].trim() : f[fd.key]
        if (fd.type === 'number') return [fd.key, v === '' || v == null ? null : Number(v)]
        // yyyy-mm-dd → 00:00 giờ VN (không để trình duyệt hiểu là 00:00 UTC rồi lệch ngày).
        if (fd.type === 'date') return [fd.key, v ? `${v}T00:00:00+07:00` : null]
        return [fd.key, v ?? '']
      })
    )

  const saveMutation = useMutation({
    mutationFn: (payload) => (editingId ? api.put(`${endpoint}/${editingId}`, payload) : api.post(endpoint, payload)),
    onSuccess: () => {
      toast.success(editingId ? `Đã cập nhật ${itemName}` : `Đã thêm ${itemName}`)
      resetForm()
      queryClient.invalidateQueries({ queryKey: [queryKey] })
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Lỗi lưu dữ liệu'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`${endpoint}/${id}`),
    onSuccess: () => {
      toast.success('Đã xoá')
      queryClient.invalidateQueries({ queryKey: [queryKey] })
    },
    onError: (e) => toast.error(e.response?.data?.error || 'Lỗi xoá'),
  })

  function resetForm() {
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  function startEdit(item) {
    setEditingId(item._id)
    setForm(
      Object.fromEntries(
        fields.map((f) => [
          f.key,
          f.type === 'date' ? toDateInput(item[f.key]) : item[f.key] == null ? '' : String(item[f.key]),
        ])
      )
    )
    setShowForm(true)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const missing = fields.find((f) => f.required && !String(form[f.key] || '').trim())
    if (missing) {
      toast.error(`Vui lòng nhập ${missing.label}`)
      return
    }
    saveMutation.mutate(toPayload(form))
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            {Icon && <Icon className="h-6 w-6 text-primary" />} {title}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {items.length} {itemName} · sửa ở đây là MiniApp cập nhật ngay, không cần build lại
          </p>
          {note && <p className="text-xs text-muted-foreground mt-1">{note}</p>}
        </div>
        <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }}>
          <Plus className="h-4 w-4 mr-1" /> Thêm {itemName}
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">{editingId ? `Sửa ${itemName}` : `Thêm ${itemName}`}</h2>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={resetForm}><X className="h-4 w-4" /></Button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fields.map((f) => (
              <div key={f.key} className={`space-y-1 ${f.wide || f.type === 'area' ? 'md:col-span-2' : ''}`}>
                <Label className="text-xs">{f.label}{f.required ? ' *' : ''}</Label>
                {f.type === 'area' ? (
                  <Textarea value={form[f.key]} onChange={set(f.key)} rows={4} placeholder={f.placeholder} />
                ) : f.type === 'select' ? (
                  <select
                    value={form[f.key]}
                    onChange={set(f.key)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                  >
                    {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                ) : (
                  <Input
                    type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                    value={form[f.key]}
                    onChange={set(f.key)}
                    placeholder={f.placeholder}
                  />
                )}
              </div>
            ))}
            <div className="md:col-span-2 flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" onClick={resetForm}>Huỷ</Button>
              <Button type="submit" size="sm" disabled={saveMutation.isPending}>
                {saveMutation.isPending && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />}
                {editingId ? 'Lưu thay đổi' : 'Thêm'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">{emptyText}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground w-8">#</th>
                  {columns.map((c) => (
                    <th key={c.key} className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider text-muted-foreground">{c.label}</th>
                  ))}
                  <th className="w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((it, i) => (
                  <tr key={it._id} className="hover:bg-gray-50 align-top">
                    <td className="px-4 py-3 text-muted-foreground text-xs">{i + 1}</td>
                    {columns.map((c) => (
                      <td key={c.key} className={`px-4 py-3 ${c.type === 'area' ? 'text-xs text-slate-600 max-w-md whitespace-pre-line line-clamp-3' : ''}`}>
                        {cellText(c, it[c.key]) || <span className="text-muted-foreground">—</span>}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" className="h-7 w-7 p-0" onClick={() => startEdit(it)}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="outline" size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:bg-destructive hover:text-white border-destructive/30"
                          onClick={() => { if (window.confirm(`Xác nhận xoá ${itemName} này?`)) deleteMutation.mutate(it._id) }}
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
