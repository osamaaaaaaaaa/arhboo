import React, { useMemo } from 'react'
import type { AppRoute, EventRecord, GuestRecord } from '../../types'

interface Props {
  events: EventRecord[]
  guests: GuestRecord[]
  onNavigate: (route: AppRoute) => void
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const dateLine = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export const Overview: React.FC<Props> = ({ events, guests, onNavigate }) => {
  const stats = useMemo(() => {
    const confirmed = guests.filter((g) => g.status === 'confirmed').length
    const declined = guests.filter((g) => g.status === 'declined').length
    const attended = guests.filter((g) => g.status === 'attended').length
    const pending = guests.filter((g) => g.status === 'pending').length
    return { total: guests.length, confirmed, declined, attended, pending }
  }, [guests])

  const upcoming = useMemo(
    () => [...events].sort((a, b) => +new Date(a.event_date) - +new Date(b.event_date)),
    [events]
  )

  const pct = (n: number) => (stats.total ? Math.round((n / stats.total) * 100) : 0)

  return (
    <>
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">المحضر</div>
          <h1 className="ldg-h1">نظرة عامة</h1>
        </div>
        <button type="button" className="ldg-primary" onClick={() => onNavigate({ name: 'event_new' })}>
          + مناسبة جديدة
        </button>
      </header>

      <div className="ldg-figs">
        <div className="ldg-fig">
          <div className="ldg-eyebrow">المناسبات</div>
          <b>{ar(events.length)}</b>
          <em>{ar(events.filter((e) => e.status === 'published').length)} منشورة</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">المدعوون</div>
          <b>{ar(stats.total)}</b>
          <em>في كل القوائم</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">أكدوا الحضور</div>
          <b>{ar(stats.confirmed)}</b>
          <em>{ar(stats.declined)} اعتذروا</em>
        </div>
        <div className="ldg-fig">
          <div className="ldg-eyebrow">حضروا البوابة</div>
          <b>{ar(stats.attended)}</b>
          <em>{stats.total ? `${ar(pct(stats.attended))}٪ من المدعوين` : '—'}</em>
        </div>
      </div>

      <section className="ldg-sec">
        <div className="ldg-sec-head">
          <div className="ldg-eyebrow">المناسبات</div>
          <span>{ar(events.length)} مسجلة</span>
        </div>

        {events.length === 0 ? (
          <p className="ldg-empty">
            مفيش مناسبات لسه.
            <button type="button" onClick={() => onNavigate({ name: 'event_new' })}>
              ابدأ بأول مناسبة
            </button>
          </p>
        ) : (
          <table className="ldg-table">
            <thead>
              <tr>
                <th>المناسبة</th>
                <th className="hide-sm">التاريخ</th>
                <th>المدعوون</th>
                <th>أكدوا</th>
                <th className="hide-sm">اعتذروا</th>
                <th className="hide-sm">البوابة</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {upcoming.map((ev) => {
                const g = guests.filter((x) => x.event_id === ev.id)
                const c = g.filter((x) => x.status === 'confirmed').length
                const d = g.filter((x) => x.status === 'declined').length
                const a = g.filter((x) => x.status === 'attended').length
                return (
                  <tr key={ev.id}>
                    <td>
                      <button
                        type="button"
                        className="ldg-rowlink"
                        onClick={() => onNavigate({ name: 'guests' })}
                        style={{ fontFamily: "'Amiri', serif", fontSize: 16 }}
                      >
                        {ev.title}
                      </button>
                      <div className="soft" style={{ fontSize: 10, marginTop: 3 }}>{ev.location}</div>
                    </td>
                    <td className="soft hide-sm">{dateLine(ev.event_date)}</td>
                    <td className="num">{ar(g.length)}</td>
                    <td className="num">{ar(c)}</td>
                    <td className="num soft hide-sm">{ar(d)}</td>
                    <td className="num hide-sm">{ar(a)}</td>
                    <td className="end">
                      <button type="button" className="ldg-quiet" onClick={() => onNavigate({ name: 'guests' })}>
                        الضيوف ←
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="ldg-sec">
        <div className="ldg-sec-head">
          <div className="ldg-eyebrow">توزيع الردود</div>
          <span>{ar(stats.total)} مدعو</span>
        </div>

        {stats.total === 0 ? (
          <p className="ldg-empty">
            لسه مفيش ردود.
            <button type="button" onClick={() => onNavigate({ name: 'guest_new' })}>
              أضف أول مدعو
            </button>
          </p>
        ) : (
          <div className="ldg-bars">
            {[
              { label: 'أكدوا', n: stats.confirmed, live: false },
              { label: 'حضروا البوابة', n: stats.attended, live: true },
              { label: 'بانتظار الرد', n: stats.pending, live: false },
              { label: 'اعتذروا', n: stats.declined, live: false },
            ].map((row) => (
              <div className="ldg-bar" key={row.label}>
                <span>{row.label}</span>
                <i>
                  <b className={row.live ? 'live' : ''} style={{ width: `${pct(row.n)}%` }} />
                </i>
                <em>{ar(row.n)}</em>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
