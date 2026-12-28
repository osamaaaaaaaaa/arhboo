import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2 } from 'lucide-react'
import type { EventRecord } from '../../types'

interface Props {
  event?: EventRecord
  userId: string
  onClose: () => void
  onSave: (payload: Omit<EventRecord, 'id' | 'created_at'> & { id?: string }) => Promise<void>
}

const CATEGORIES = [
  { value: 'wedding', label: 'زفاف' },
  { value: 'engagement', label: 'خطوبة' },
  { value: 'birthday', label: 'عيد ميلاد' },
  { value: 'corporate', label: 'مناسبة عمل' },
]

export const EventPanel: React.FC<Props> = ({ event, userId, onClose, onSave }) => {
  const [title, setTitle] = useState(event?.title || '')
  const [category, setCategory] = useState<string>(event?.category || 'wedding')
  const [status, setStatus] = useState<'published' | 'draft'>(event?.status === 'draft' ? 'draft' : 'published')
  const [description, setDescription] = useState(event?.description || '')
  const [date, setDate] = useState(
    event?.event_date ? new Date(event.event_date).toISOString().slice(0, 16) : ''
  )
  const [location, setLocation] = useState(event?.location || '')
  const [mapUrl, setMapUrl] = useState(event?.map_url || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    if (!title.trim()) {
      setError('اكتب اسم المناسبة.')
      return
    }
    if (!date) {
      setError('حدد التاريخ والوقت.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await onSave({
        id: event?.id,
        user_id: event?.user_id || userId,
        title: title.trim(),
        description: description.trim(),
        event_date: new Date(date).toISOString(),
        location: location.trim(),
        status,
        category: category as EventRecord['category'],
        cover_image: event?.cover_image || '',
        map_url: mapUrl.trim(),
        design_config: event?.design_config || {},
      } as Omit<EventRecord, 'id' | 'created_at'> & { id?: string })
      onClose()
    } catch {
      setError('مش قادرين نحفظ المناسبة. جرّب تاني.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="ldg-panel-wrap" dir="rtl">
      <div className="ldg-panel-scrim" onClick={onClose} />
      <form className="ldg-panel" onSubmit={submit}>
        <header className="ldg-head" style={{ alignItems: 'center' }}>
          <div>
            <div className="ldg-eyebrow">{event ? 'تعديل' : 'إنشاء'}</div>
            <h2 className="ldg-h2">{event ? event.title : 'مناسبة جديدة'}</h2>
          </div>
          <button type="button" className="ldg-quiet" onClick={onClose}>
            إغلاق
          </button>
        </header>

        <label className="ldg-field">
          <span>اسم المناسبة</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="حفل زفاف…" autoFocus />
        </label>

        <div className="ldg-two">
          <label className="ldg-field">
            <span>النوع</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </label>
          <label className="ldg-field">
            <span>الحالة</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}>
              <option value="published">منشورة</option>
              <option value="draft">مسودة</option>
            </select>
          </label>
        </div>

        <label className="ldg-field">
          <span>التاريخ والوقت</span>
          <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <label className="ldg-field">
          <span>المكان</span>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="القاعة — المدينة" />
        </label>

        <label className="ldg-field">
          <span>رابط الخريطة (اختياري)</span>
          <input value={mapUrl} onChange={(e) => setMapUrl(e.target.value)} placeholder="https://maps.google.com/?q=..." dir="ltr" />
        </label>

        <label className="ldg-field">
          <span>رسالة للمدعوين (اختياري)</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
        </label>

        {error && <p className="ldg-error">{error}</p>}

        <div className="ldg-panel-foot">
          <button type="submit" className="ldg-primary-solid" disabled={saving}>
            {saving ? 'بنحفظ…' : event ? 'حفظ التعديل' : 'حفظ ونشر'}
          </button>
          {saving && <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#7C7770' }} />}
        </div>
      </form>
    </div>,
    document.body
  )
}
