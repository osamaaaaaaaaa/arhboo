import React, { useMemo } from 'react'
import type { AppRoute, EventRecord, GuestRecord } from '../../types'
import { buildInviteUrl } from '../../lib/formatters'

interface Props {
  event: EventRecord
  guests: GuestRecord[]
  onNavigate: (route: AppRoute) => void
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const dateLine = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-arab', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
const stateText = (s: GuestRecord['status']) =>
  s === 'attended' ? 'حضر' : s === 'confirmed' ? 'أكد' : s === 'declined' ? 'اعتذر' : 'بانتظار'

export const EventDetail: React.FC<Props> = ({ event, guests, onNavigate }) => {
  const rows = useMemo(() => guests.filter((g) => g.event_id === event.id), [guests, event.id])
  const confirmed = rows.filter((g) => g.status === 'confirmed').length
  const declined = rows.filter((g) => g.status === 'declined').length
  const attended = rows.filter((g) => g.status === 'attended').length
  const pending = rows.filter((g) => g.status === 'pending').length

  return (
    <>
      <button type="button" className="ldg-quiet" onClick={() => onNavigate({ name: 'events' })}>
        → كل المناسبات
      </button>

      <header className="ldg-head" style={{ marginTop: 18 }}>
        <div>
          <div className="ldg-eyebrow">{event.status === 'published' ? 'منشورة' : 'مسودة'}</div>
          <h1 className="ldg-h1">{event.title}</h1>
          <div className="soft" style={{ fontSize: 12, marginTop: 10, color: '#7C7770' }}>
            {dateLine(event.event_date)} · {event.location}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'baseline' }}>
          <button type="button" className="ldg-primary" onClick={() => onNavigate({ name: 'door', eventId: event.id })}>
            بوابة الاستقبال
          </button>
          <button type="button" className="ldg-quiet" onClick={() => onNavigate({ name: 'event_edit', eventId: event.id })}>
            تعديل المناسبة
          </button>
        </div>
      </header>

      <div className="ldg-figs">
        <div className="ldg-fig">
          <div className="ldg-eyebrow">المدعوون</div>
          <b>{ar(rows.length)}</b>
          <em>في القائمة</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">أكدوا</div>
          <b>{ar(confirmed)}</b>
          <em>{ar(declined)} اعتذروا</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">بانتظار الرد</div>
          <b>{ar(pending)}</b>
          <em>لسه مردوش</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">حضروا البوابة</div>
          <b>{ar(attended)}</b>
          <em>{rows.length ? `${ar(Math.round((attended / rows.length) * 100))}٪` : '—'}</em>
        </div>
      </div>

      <section className="ldg-sec">
        <div className="ldg-sec-head">
          <div className="ldg-eyebrow">الضيوف</div>
          <button type="button" className="ldg-quiet" onClick={() => onNavigate({ name: 'guests' })}>
            القائمة الكاملة ←
          </button>
        </div>

        {rows.length === 0 ? (
          <p className="ldg-empty">
            مفيش ضيوف في المناسبة دي.
            <button type="button" onClick={() => onNavigate({ name: 'guest_new' })}>
              أضف أول مدعو
            </button>
          </p>
        ) : (
          <table className="ldg-table">
            <thead>
              <tr>
                <th>المدعو</th>
                <th className="hide-sm">الجوال</th>
                <th>الحالة</th>
                <th className="hide-sm">المرافقون</th>
                <th className="hide-sm">الرمز</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => {
                const link = buildInviteUrl(window.location.origin, g.invite_token || g.qr_code)
                return (
                  <tr key={g.id}>
                    <td>{g.name}</td>
                    <td className="soft ltr hide-sm">{g.phone || '—'}</td>
                    <td>{stateText(g.status)}</td>
                    <td className="num hide-sm">{ar(g.companions_count)}</td>
                    <td className="soft ltr hide-sm">{g.qr_code}</td>
                    <td className="end">
                      <button type="button" className="ldg-quiet" onClick={() => navigator.clipboard?.writeText(link)}>
                        نسخ الرابط
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}
