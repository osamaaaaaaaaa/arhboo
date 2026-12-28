import React, { useState } from 'react'
import type { AppRoute, EventRecord } from '../types'
import { EventPanel } from './ledger/EventPanel'

interface EventsPageProps {
  events: EventRecord[]
  guestCounts: Record<string, number>
  onNavigate: (route: AppRoute) => void
  onDeleteEvent: (eventId: string) => Promise<void>
  onSave?: (payload: Omit<EventRecord, 'id' | 'created_at'> & { id?: string }) => Promise<void>
  userId?: string
  openNew?: boolean
  openEditId?: string
  guestsByEvent?: Record<string, { confirmed: number; declined: number; attended: number }>
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const dateLine = (iso: string) => {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  onNavigate,
  onDeleteEvent,
  onSave,
  userId,
  openNew,
  openEditId,
  guestsByEvent,
}) => {
  const [panel, setPanel] = useState<'new' | string | null>(openNew ? 'new' : openEditId || null)
  const editing = panel && panel !== 'new' ? events.find((e) => e.id === panel) : undefined

  const close = () => {
    setPanel(null)
    onNavigate({ name: 'events' })
  }

  return (
    <>
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">إدارة المناسبات</div>
          <h1 className="ldg-h1">المناسبات</h1>
        </div>
        <button type="button" className="ldg-primary" onClick={() => setPanel('new')}>
          + مناسبة جديدة
        </button>
      </header>

      {events.length === 0 ? (
        <p className="ldg-empty">
          مفيش مناسبات لسه.
          <button type="button" onClick={() => setPanel('new')}>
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
              <th className="hide-sm">أكدوا</th>
              <th>الحالة</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {events.map((ev) => {
              const counts = guestsByEvent?.[ev.id]
              const invited = counts ? counts.confirmed + counts.declined : undefined
              return (
                <tr key={ev.id}>
                  <td>
                    <button
                      type="button"
                      className="ldg-rowlink"
                      style={{ fontFamily: "'Amiri', serif", fontSize: 16 }}
                      onClick={() => onNavigate({ name: 'event', eventId: ev.id })}
                    >
                      {ev.title}
                    </button>
                    <div className="soft" style={{ fontSize: 10, marginTop: 3 }}>{ev.location}</div>
                  </td>
                  <td className="soft hide-sm">{dateLine(ev.event_date)}</td>
                  <td className="num">{counts ? ar(invited ?? 0) : '—'}</td>
                  <td className="num soft hide-sm">{counts ? ar(counts.confirmed) : '—'}</td>
                  <td className="soft">{ev.status === 'published' ? 'منشورة' : 'مسودة'}</td>
                  <td className="end">
                    <button type="button" className="ldg-quiet" onClick={() => setPanel(ev.id)} style={{ marginLeft: 14 }}>
                      تعديل
                    </button>
                    <button
                      type="button"
                      className="ldg-quiet"
                      onClick={async () => {
                        if (!window.confirm(`حذف «${ev.title}»؟ ضيوفها هيتحذفوا معاها.`)) return
                        await onDeleteEvent(ev.id)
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

      {panel && onSave && userId && (
        <EventPanel event={editing} userId={userId} onClose={close} onSave={onSave} />
      )}
    </>
  )
}
