import React, { useState } from 'react'
import { CalendarDays, Edit3, Eye, MapPin, Plus, Search, Trash2 } from 'lucide-react'
import type { AppRoute, EventRecord } from '../types'
import { SearchableSelect, type SelectOption } from '../components/ui/SearchableSelect'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { formatArabicDate } from '../lib/formatters'

interface EventsPageProps {
  events: EventRecord[]
  guestCounts: Record<string, number>
  onNavigate: (route: AppRoute) => void
  onDeleteEvent: (id: string) => Promise<void>
}

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'جميع الحالات' },
  { value: 'published', label: 'منشورة' },
  { value: 'draft', label: 'مسودة' },
  { value: 'completed', label: 'منتهية' },
]

const STATUS_META: Record<string, { label: string; cls: string }> = {
  published: {
    label: 'منشورة',
    cls: 'border-emerald-900/60 bg-emerald-950/30 text-emerald-400',
  },
  draft: {
    label: 'مسودة',
    cls: 'border-zinc-700 bg-zinc-900 text-zinc-300',
  },
  completed: {
    label: 'منتهية',
    cls: 'border-zinc-800 bg-[#09090B] text-zinc-500',
  },
}

export const EventsPage: React.FC<EventsPageProps> = ({
  events,
  guestCounts,
  onNavigate,
  onDeleteEvent,
}) => {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null)

  const filtered = events.filter((ev) => {
    const matchesQuery =
      !search.trim() ||
      ev.title.toLowerCase().includes(search.trim().toLowerCase()) ||
      ev.location.toLowerCase().includes(search.trim().toLowerCase())
    const matchesStatus = statusFilter === 'all' || ev.status === statusFilter
    return matchesQuery && matchesStatus
  })

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">إدارة المناسبات</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            إنشاء المناسبات، متابعة حالة النشر، والوصول السريع لتصميم الدعوة
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'event_new' })}
          className="h-8 px-3 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>إنشاء مناسبة جديدة</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute right-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المناسبة أو الموقع..."
            className="w-full h-8 pr-8 pl-3 rounded-md bg-[#111114] border border-zinc-800 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-600"
          />
        </div>

        <SearchableSelect
          size="sm"
          className="w-44"
          options={STATUS_FILTER_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder="تصفية بالحالة"
        />
      </div>

      {/* Events Table */}
      <div className="rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <CalendarDays className="w-7 h-7 text-zinc-600 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-zinc-200">
                لا توجد مناسبات مطابقة
              </p>
              <p className="text-xs text-zinc-500">
                أنشئ مناسبة جديدة لتجهيز رابط الدعوة الذكية وقائمة الضيوف
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'event_new' })}
              className="h-8 px-3 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إنشاء مناسبة</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-[#09090B] text-[11px] font-medium text-zinc-400">
                  <th className="py-2.5 px-4">المناسبة</th>
                  <th className="py-2.5 px-4">الموعد</th>
                  <th className="py-2.5 px-4">الموقع</th>
                  <th className="py-2.5 px-4">المدعوين</th>
                  <th className="py-2.5 px-4">الحالة</th>
                  <th className="py-2.5 px-4 text-left">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 text-xs">
                {filtered.map((ev) => {
                  const statusInfo = STATUS_META[ev.status] || STATUS_META.draft
                  return (
                    <tr key={ev.id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-4 font-medium text-zinc-100">
                        {ev.title}
                      </td>
                      <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">
                        {formatArabicDate(ev.event_date)}
                      </td>
                      <td className="py-3 px-4 text-zinc-400">
                        <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                          <MapPin className="w-3 h-3 shrink-0 text-zinc-500" />
                          {ev.location}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 tabular-nums whitespace-nowrap">
                        {guestCounts[ev.id] || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium ${statusInfo.cls}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onNavigate({ name: 'invite', code: ev.id })}
                            title="معاينة الدعوة"
                            className="h-7 px-2 rounded border border-zinc-800 bg-[#09090B] text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ name: 'event_edit', eventId: ev.id })
                            }
                            title="تعديل"
                            className="h-7 px-2 rounded border border-zinc-800 bg-[#09090B] text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800 flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            title="حذف"
                            className="h-7 w-7 rounded border border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-red-400 hover:border-red-900/50 flex items-center justify-center"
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
        title="حذف المناسبة"
        description={`هل أنت متأكد من حذف "${deleteTarget?.title || ''}"؟ سيتم إزالة كافة بيانات الدعوة المرتبطة بها.`}
        confirmLabel="حذف المناسبة"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteEvent(deleteTarget.id)
            setDeleteTarget(null)
          }
        }}
      />
    </div>
  )
}
