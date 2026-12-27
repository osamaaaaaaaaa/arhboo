import React, { useState } from 'react'
import { Check, Copy, Eye, MessageCircle, Plus, Search, Trash2, Users } from 'lucide-react'
import type { AppRoute, EventRecord, GuestRecord, GuestStatus } from '../types'
import { SearchableSelect, type SelectOption } from '../components/ui/SearchableSelect'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { buildWhatsAppInviteLink } from '../lib/formatters'

interface GuestsPageProps {
  events: EventRecord[]
  guests: GuestRecord[]
  onNavigate: (route: AppRoute) => void
  onUpdateStatus: (guestId: string, status: GuestStatus) => Promise<void>
  onDeleteGuest: (guestId: string) => Promise<void>
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'pending', label: 'بانتظار الرد' },
  { value: 'confirmed', label: 'مؤكد الحضور' },
  { value: 'attended', label: 'حضر بالبوابة' },
  { value: 'declined', label: 'معتذر' },
]

const ROW_STATUS_OPTIONS: SelectOption[] = STATUS_OPTIONS.filter(
  (o) => o.value !== 'all'
)

export const GuestsPage: React.FC<GuestsPageProps> = ({
  events,
  guests,
  onNavigate,
  onUpdateStatus,
  onDeleteGuest,
}) => {
  const [search, setSearch] = useState('')
  const [eventFilter, setEventFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GuestRecord | null>(null)

  const eventOptions: SelectOption[] = [
    { value: 'all', label: 'جميع المناسبات' },
    ...events.map((e) => ({ value: e.id, label: e.title })),
  ]

  const eventTitleMap = Object.fromEntries(events.map((e) => [e.id, e.title]))

  const filtered = guests.filter((g) => {
    const matchesSearch =
      !search.trim() ||
      g.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      g.phone.includes(search.trim()) ||
      g.qr_code.toLowerCase().includes(search.trim().toLowerCase())
    const matchesEvent = eventFilter === 'all' || g.event_id === eventFilter
    const matchesStatus = statusFilter === 'all' || g.status === statusFilter
    return matchesSearch && matchesEvent && matchesStatus
  })

  const confirmedCount = filtered.filter((g) => g.status === 'confirmed').length
  const attendedCount = filtered.filter((g) => g.status === 'attended').length
  const pendingCount = filtered.filter((g) => g.status === 'pending').length
  const declinedCount = filtered.filter((g) => g.status === 'declined').length

  const copyInviteLink = async (guest: GuestRecord) => {
    const url = `${window.location.origin}/?invite=${guest.qr_code}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedId(guest.id)
      window.setTimeout(() => setCopiedId(null), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">
            قائمة المدعوين والحضور
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            إرسال الدعوات الشخصية عبر واتساب، متابعة الردود لحظياً، ونسخ الروابط الخاصة
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'guest_new' })}
          className="h-8 px-3 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إضافة مدعو</span>
        </button>
      </div>

      {/* Live Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { label: 'الإجمالي', value: filtered.length },
          { label: 'مؤكد الحضور', value: confirmedCount },
          { label: 'حضر بالبوابة', value: attendedCount },
          { label: 'بانتظار الرد', value: pendingCount },
          { label: 'معتذر', value: declinedCount },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-md border border-zinc-800 bg-[#111114] px-3 py-2.5 flex items-center justify-between"
          >
            <span className="text-[11px] text-zinc-400">{stat.label}</span>
            <span className="text-sm font-semibold text-zinc-100 tabular-nums whitespace-nowrap">
              {stat.value}
            </span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[210px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute right-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث بالاسم، الجوال، أو رمز الدخول..."
            className="w-full h-8 pr-8 pl-3 rounded-md bg-[#111114] border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
          />
        </div>

        <SearchableSelect
          size="sm"
          className="w-48"
          options={eventOptions}
          value={eventFilter}
          onChange={setEventFilter}
          placeholder="كل المناسبات"
        />

        <SearchableSelect
          size="sm"
          className="w-40"
          options={STATUS_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="كل الحالات"
        />
      </div>

      {/* Table */}
      <div className="rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <Users className="w-7 h-7 text-zinc-600 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-200">
                لا يوجد مدعوون مطابقون
              </p>
              <p className="text-xs text-zinc-500">
                أضف مدعوين لإصدار بطاقات الدخول الذكية ومتابعة حضورهم
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'guest_new' })}
              className="h-8 px-3 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مدعو</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-[#09090B] text-[11px] font-medium text-zinc-400">
                  <th className="py-2.5 px-4">المدعو</th>
                  <th className="py-2.5 px-4">المناسبة</th>
                  <th className="py-2.5 px-4">الجوال</th>
                  <th className="py-2.5 px-4">المرافقون</th>
                  <th className="py-2.5 px-4">الحالة</th>
                  <th className="py-2.5 px-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 text-xs">
                {filtered.map((guest) => {
                  const personalUrl = `${window.location.origin}/?invite=${guest.qr_code}`
                  const waHref = buildWhatsAppInviteLink({
                    phone: guest.phone,
                    guestName: guest.name,
                    eventTitle: eventTitleMap[guest.event_id] || 'مناسبتنا',
                    inviteUrl: personalUrl,
                  })

                  return (
                    <tr key={guest.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-zinc-100">{guest.name}</div>
                        <div className="text-[11px] text-zinc-500 font-mono">
                          {guest.qr_code}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-400">
                        {eventTitleMap[guest.event_id] || 'مناسبة'}
                      </td>
                      <td className="py-3 px-4 text-zinc-400 font-mono" dir="ltr">
                        {guest.phone}
                      </td>
                      <td className="py-3 px-4 text-zinc-300 tabular-nums whitespace-nowrap">
                        {guest.companions_count}
                      </td>
                      <td className="py-3 px-4 w-40">
                        <SearchableSelect
                          size="sm"
                          options={ROW_STATUS_OPTIONS}
                          value={guest.status}
                          onChange={(val) =>
                            onUpdateStatus(guest.id, val as GuestStatus)
                          }
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            title="إرسال الدعوة عبر واتساب"
                            className="h-7 px-2 rounded border border-emerald-900/60 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-950/60 flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>واتساب</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => copyInviteLink(guest)}
                            className="h-7 px-2 rounded border border-zinc-800 bg-[#09090B] text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === guest.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === guest.id ? 'تم النسخ' : 'الرابط'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ name: 'invite', code: guest.qr_code })
                            }
                            className="h-7 px-2 rounded border border-zinc-800 bg-[#09090B] text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>البطاقة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(guest)}
                            className="h-7 w-7 rounded border border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-red-400 hover:border-red-900/50 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="إزالة المدعو"
        description={`هل تريد حذف "${deleteTarget?.name || ''}" من قائمة الضيوف؟ لن يعمل رابط الدعوة الخاص به بعد الحذف.`}
        confirmLabel="حذف المدعو"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteGuest(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
      />
    </div>
  )
}
