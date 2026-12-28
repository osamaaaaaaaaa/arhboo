import React, { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Loader2 } from 'lucide-react'
import type { EventRecord } from '../../types'

interface Props {
  events: EventRecord[]
  defaultEventId?: string
  onClose: () => void
  onAdd: (eventId: string, rows: { name: string; phone: string }[]) => Promise<number>
}

const parse = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, phone = ''] = line.split(/[,،\t]/)
      return { name: (name || '').trim(), phone: phone.trim() }
    })
    .filter((r) => r.name.length > 0)

export const BulkAddPanel: React.FC<Props> = ({ events, defaultEventId, onClose, onAdd }) => {
  const [eventId, setEventId] = useState(defaultEventId || events[0]?.id || '')
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const rows = useMemo(() => parse(text), [text])
  const duplicates = useMemo(() => {
    const seen = new Set<string>()
    let dupes = 0
    rows.forEach((r) => {
      if (seen.has(r.name)) dupes += 1
      seen.add(r.name)
    })
    return dupes
  }, [rows])

  const commit = async () => {
    if (!eventId || rows.length === 0 || saving) return
    setSaving(true)
    setError(null)
    try {
      const added = await onAdd(eventId, rows)
      setResult(added)
      setText('')
    } catch {
      setError('مش قادرين نضيف الدفعة. مفيش حد اتسجل — جرّب تاني.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div className="ldg-panel-wrap" dir="rtl">
      <div className="ldg-panel-scrim" onClick={onClose} />
      <div className="ldg-panel">
        <header className="ldg-head" style={{ alignItems: 'center' }}>
          <div>
            <div className="ldg-eyebrow">إضافة دفعة</div>
            <h2 className="ldg-h2">قائمة أسماء</h2>
          </div>
          <button type="button" className="ldg-quiet" onClick={onClose}>
            إغلاق
          </button>
        </header>

        <label className="ldg-field">
          <span>المناسبة</span>
          <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </label>

        <label className="ldg-field">
          <span>الأسماء — اسم في كل سطر، والجوال بعد فاصلة لو حبيت</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder={'سارة العتيبي\nمحمود عبد الرحمن, +201222334455\nنورهان فؤاد'}
            autoFocus
          />
        </label>

        <p className="ldg-note">
          {rows.length === 0
            ? 'لسه مفيش أسماء.'
            : `${rows.length} اسم${duplicates ? ` · ${duplicates} مكرر في القائمة` : ''}`}
        </p>

        {rows.length > 0 && (
          <div className="ldg-bulk-preview">
            {rows.slice(0, 40).map((r, i) => (
              <div className="ldg-bulk-row" key={`${r.name}-${i}`}>
                <span>{r.name}</span>
                <em>{r.phone || '—'}</em>
              </div>
            ))}
          </div>
        )}

        {error && <p className="ldg-error">{error}</p>}
        {result !== null && (
          <p className="ldg-note" style={{ color: '#C9A25B' }}>
            اتضاف {result} مدعو، ولكل واحد رابط ورمز خاص بيه.
          </p>
        )}

        <div className="ldg-panel-foot">
          <button type="button" className="ldg-primary-solid" onClick={commit} disabled={saving || rows.length === 0 || !eventId}>
            {saving ? 'بنضيف…' : rows.length ? `أضف ${rows.length}` : 'أضف'}
          </button>
          {saving && <Loader2 className="w-4 h-4 animate-spin" style={{ color: '#7C7770' }} />}
        </div>
      </div>
    </div>,
    document.body
  )
}
