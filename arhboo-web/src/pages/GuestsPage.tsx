import React, { useMemo, useState } from 'react'
import type { AppRoute, EventRecord, GuestRecord, GuestStatus } from '../types'
import { buildInviteUrl, buildWhatsAppInviteLink } from '../lib/formatters'
import { BulkAddPanel } from './ledger/BulkAddPanel'
import { resolveTemplate, renderInviteMessage } from '../templates'

interface GuestsPageProps {
  events: EventRecord[]
  guests: GuestRecord[]
  onNavigate: (route: AppRoute) => void
  onUpdateStatus: (guestId: string, status: GuestStatus) => Promise<void>
  onDeleteGuest: (guestId: string) => Promise<void>
  onBulkAdd?: (eventId: string, rows: { name: string; phone: string }[]) => Promise<number>
  initialEventId?: string
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const STATE_AR: Record<GuestStatus, string> = {
  pending: 'بانتظار',
  confirmed: 'مؤكد',
  attended: 'حضر',
  declined: 'معتذر',
}

export const GuestsPage: React.FC<GuestsPageProps> = ({
  events,
  guests,
  onNavigate,
  onUpdateStatus,
  onDeleteGuest,
  onBulkAdd,
  initialEventId,
}) => {
  const [query, setQuery] = useState('')
  const [eventFilter, setEventFilter] = useState(initialEventId || 'all')
  const [statusFilter, setStatusFilter] = useState<'all' | GuestStatus>('all')
  const [bulk, setBulk] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [sheet, setSheet] = useState<string | null>(null)

  const rows = useMemo(() => {
    const q = query.trim()
    return guests.filter((g) => {
      if (eventFilter !== 'all' && g.event_id !== eventFilter) return false
      if (statusFilter !== 'all' && g.status !== statusFilter) return false
      if (!q) return true
      return g.name.includes(q) || (g.phone || '').includes(q) || g.qr_code.includes(q)
    })
  }, [guests, query, eventFilter, statusFilter])

  const titleOf = (id: string) => events.find((e) => e.id === id)?.title || '—'

  return (
    <>
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">المدعوون</div>
          <h1 className="ldg-h1">الضيوف</h1>
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'baseline' }}>
          {onBulkAdd && (
            <button type="button" className="ldg-quiet" onClick={() => setBulk(true)}>
              إضافة دفعة
            </button>
          )}
          <button type="button" className="ldg-primary" onClick={() => onNavigate({ name: 'guest_new' })}>
            + مدعو
          </button>
        </div>
      </header>

      <div className="ldg-filters">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بالاسم أو الرقم أو الرمز"
          aria-label="بحث"
        />
        <select value={eventFilter} onChange={(e) => setEventFilter(e.target.value)} aria-label="المناسبة">
          <option value="all">كل المناسبات</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>{ev.title}</option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | GuestStatus)} aria-label="الحالة">
          <option value="all">كل الحالات</option>
          <option value="pending">بانتظار الرد</option>
          <option value="confirmed">مؤكد الحضور</option>
          <option value="attended">حضر بالبوابة</option>
          <option value="declined">معتذر</option>
        </select>
      </div>

      {rows.length === 0 ? (
        <p className="ldg-empty">
          {guests.length === 0 ? 'مفيش ضيوف لسه.' : 'مفيش ضيوف مطابقين للبحث.'}
          {guests.length === 0 && (
            <button type="button" onClick={() => onNavigate({ name: 'guest_new' })}>
              أضف أول مدعو
            </button>
          )}
        </p>
      ) : (
        <table className="ldg-table guest-table">
          <thead>
            <tr>
              <th>المدعو</th>
              <th className="hide-sm">المناسبة</th>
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
              const ev = events.find((e) => e.id === g.event_id)
              return (
                <tr key={g.id}>
                  <td>{g.name}</td>
                  <td className="soft hide-sm">{titleOf(g.event_id)}</td>
                  <td className="soft ltr hide-sm">{g.phone || '—'}</td>
                  <td>
                    <select
                      className="ldg-inline-select"
                      value={g.status}
                      disabled={busy === g.id}
                      onChange={async (e) => {
                        setBusy(g.id)
                        await onUpdateStatus(g.id, e.target.value as GuestStatus)
                        setBusy(null)
                      }}
                      aria-label={`حالة ${g.name}`}
                    >
                      <option value="pending">بانتظار</option>
                      <option value="confirmed">أكد</option>
                      <option value="attended">حضر</option>
                      <option value="declined">اعتذر</option>
                    </select>
                  </td>
                  <td className="num hide-sm">{ar(g.companions_count)}</td>
                  <td className="soft ltr hide-sm">{g.qr_code}</td>
                  <td className="end">
                    <button type="button" className="ldg-quiet" onClick={() => navigator.clipboard?.writeText(link)}>
                      نسخ
                    </button>
                    <a
                      href={buildWhatsAppInviteLink({
                        phone: g.phone,
                        guestName: g.name,
                        eventTitle: ev?.title || '',
                        inviteUrl: link,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="ldg-quiet"
                      style={{ margin: '0 12px' }}
                    >
                      واتساب
                    </a>
                    <button
                      type="button"
                      className="ldg-quiet"
                      onClick={() => {
                        window.history.replaceState({}, '', `/invite/${g.invite_token || g.qr_code}`)
                        onNavigate({ name: 'invite', code: g.invite_token || g.qr_code })
                      }}
                    >
                      الدعوة
                    </button>
                    <button
                      type="button"
                      className="ldg-quiet"
                      style={{ marginRight: 12 }}
                      onClick={async () => {
                        if (!window.confirm(`حذف «${g.name}» من القائمة؟`)) return
                        await onDeleteGuest(g.id)
                      }}
                    >
                      حذف
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}


      <div className="guest-cards">
        {rows.map((g) => (
          <div className="guest-card" key={g.id}>
            <div className="gc-l1">
              <b>{g.name}</b>
              <span className={`gc-state ${g.status}`}>{STATE_AR[g.status]}</span>
            </div>
            <div className="gc-l2">
              {titleOf(g.event_id)} · <span className="ltr">{g.phone || '—'}</span>
            </div>
            <button
              type="button"
              className="gc-more"
              onClick={() => setSheet(g.id)}
              aria-label={`إجراءات ${g.name}`}
            >
              ⋯
            </button>
          </div>
        ))}
      </div>

      {sheet && (() => {
        const g = rows.find((r) => r.id === sheet)
        if (!g) return null
        const link = buildInviteUrl(window.location.origin, g.invite_token || g.qr_code)
        const ev = events.find((e) => e.id === g.event_id)
        const close = () => setSheet(null)
        return (
          <div className="guest-sheet-wrap">
            <div className="guest-sheet-scrim" onClick={close} />
            <div className="guest-sheet" role="dialog" aria-label={`إجراءات ${g.name}`}>
              <h3>{g.name}</h3>
              <p className="gs-sub">
                {titleOf(g.event_id)} · {g.phone || 'بدون رقم'} · {g.qr_code}
              </p>
              <div className="gs-states">
                {(['pending', 'confirmed', 'attended', 'declined'] as GuestStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={g.status === st ? 'on' : ''}
                    onClick={async () => {
                      setBusy(g.id)
                      await onUpdateStatus(g.id, st)
                      setBusy(null)
                      close()
                    }}
                  >
                    {STATE_AR[st]}
                  </button>
                ))}
              </div>
              <div className="gs-actions">
                <button type="button" onClick={() => { void navigator.clipboard?.writeText(link); close() }}>
                  نسخ الرابط
                </button>
                <a
                  href={buildWhatsAppInviteLink({
                    phone: g.phone,
                    guestName: g.name,
                    eventTitle: ev?.title || '',
                    inviteUrl: link,
                    message: renderInviteMessage(resolveTemplate(ev?.design_config), {
                      name: g.name,
                      event: ev?.title || '',
                      date: ev ? new Intl.DateTimeFormat('ar-EG-u-nu-arab', { dateStyle: 'long' }).format(new Date(ev.event_date)) : '',
                      link,
                    }),
                  })}
                  target="_blank"
                  rel="noreferrer"
                  onClick={close}
                >
                  واتساب
                </a>
                <button
                  type="button"
                  onClick={() => {
                    window.history.replaceState({}, '', `/invite/${g.invite_token || g.qr_code}`)
                    onNavigate({ name: 'invite', code: g.invite_token || g.qr_code })
                  }}
                >
                  الدعوة
                </button>
                <button
                  type="button"
                  className="danger"
                  onClick={async () => {
                    close()
                    if (!window.confirm(`حذف «${g.name}» من القائمة؟`)) return
                    await onDeleteGuest(g.id)
                  }}
                >
                  حذف
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {bulk && onBulkAdd && (
        <BulkAddPanel
          events={events}
          defaultEventId={eventFilter !== 'all' ? eventFilter : events[0]?.id}
          onClose={() => setBulk(false)}
          onAdd={onBulkAdd}
        />
      )}
    </>
  )
}
