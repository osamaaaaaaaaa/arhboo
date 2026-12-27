import React from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpLeft,
  CalendarCheck,
  CalendarDays,
  Palette,
  Plus,
  QrCode,
  UserPlus,
  Users,
} from 'lucide-react'
import type { AppRoute, EventRecord, GuestRecord } from '../types'
import { formatArabicDate } from '../lib/formatters'

interface OverviewPageProps {
  events: EventRecord[]
  guests: GuestRecord[]
  onNavigate: (route: AppRoute) => void
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  events,
  guests,
  onNavigate,
}) => {
  const totalEvents = events.length
  const publishedEvents = events.filter((e) => e.status === 'published').length
  const totalGuests = guests.length
  const confirmedGuests = guests.filter(
    (g) => g.status === 'confirmed' || g.status === 'attended'
  ).length
  const attendedGuests = guests.filter((g) => g.status === 'attended').length
  const pendingGuests = guests.filter((g) => g.status === 'pending').length
  const declinedGuests = guests.filter((g) => g.status === 'declined').length

  const attendanceRate =
    confirmedGuests > 0 ? Math.round((attendedGuests / confirmedGuests) * 100) : 0

  const distribution = [
    {
      label: 'مؤكد الحضور',
      count: Math.max(0, confirmedGuests - attendedGuests),
      color: 'bg-[#F2CA74]',
    },
    { label: 'حضر بالبوابة', count: attendedGuests, color: 'bg-emerald-400' },
    { label: 'بانتظار الرد', count: pendingGuests, color: 'bg-zinc-500' },
    { label: 'معتذر', count: declinedGuests, color: 'bg-red-500/80' },
  ]
  const maxDist = Math.max(...distribution.map((d) => d.count), 1)

  const upcomingEvents = [...events]
    .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
    .slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">نظرة عامة</h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            ملخص الأداء الفوري للمناسبات، استجابات المدعوين، وحركة البوابة
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'event_new' })}
          className="h-8 px-3.5 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>مناسبة جديدة</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'إجمالي المناسبات',
            value: String(totalEvents),
            sub: `${publishedEvents} منشورة حالياً`,
            icon: CalendarDays,
          },
          {
            label: 'إجمالي المدعوين',
            value: String(totalGuests),
            sub: 'عبر جميع القوائم النشطة',
            icon: Users,
          },
          {
            label: 'تأكيدات الحضور',
            value: String(confirmedGuests),
            sub: `${pendingGuests} بانتظار الرد`,
            icon: CalendarCheck,
          },
          {
            label: 'الحضور الفعلي بالبوابة',
            value: `${attendanceRate}%`,
            sub: `${attendedGuests} تم التحقق من بطاقتهم`,
            icon: QrCode,
          },
        ].map((kpi, idx) => {
          const Icon = kpi.icon
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2 }}
              className="rounded-lg border border-zinc-800 bg-[#111114] hover:border-zinc-700 p-4 space-y-3 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-400">{kpi.label}</span>
                <div className="w-7 h-7 rounded-md border border-[#D4A553]/30 bg-[#171613] text-[#F2CA74] flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="text-2xl font-semibold text-zinc-100 whitespace-nowrap tabular-nums">
                {kpi.value}
              </div>
              <div className="text-[11px] text-zinc-500">{kpi.sub}</div>
            </motion.div>
          )
        })}
      </div>

      {/* Quick Launchpad */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          {
            title: 'إنشاء مناسبة جديدة',
            desc: 'حدّد الموعد والموقع والغلاف البصري وابدأ استقبال الردود.',
            icon: CalendarDays,
            target: { name: 'event_new' } as AppRoute,
          },
          {
            title: 'إضافة مدعو وإرسال واتساب',
            desc: 'أصدر رابطاً شخصياً وبطاقة دخول فريدة لكل ضيف.',
            icon: UserPlus,
            target: { name: 'guest_new' } as AppRoute,
          },
          {
            title: 'استوديو تصميم الدعوات',
            desc: 'اختر الهوية الملكية وخصص العبارات والمزايا التفاعلية.',
            icon: Palette,
            target: { name: 'studio' } as AppRoute,
          },
        ].map((action, idx) => {
          const Icon = action.icon
          return (
            <motion.button
              key={action.title}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.16 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onNavigate(action.target)}
              className="text-right rounded-lg border border-zinc-800 bg-[#111114] hover:border-[#D4A553]/45 p-4 flex items-start justify-between gap-3 transition-colors group cursor-pointer"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#F2CA74]" />
                  <span className="text-xs font-semibold text-zinc-100">
                    {action.title}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  {action.desc}
                </p>
              </div>
              <ArrowUpLeft className="w-4 h-4 text-zinc-600 group-hover:text-[#F2CA74] shrink-0 transition-colors" />
            </motion.button>
          )
        })}
      </div>

      {/* Distribution & Upcoming Events */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Distribution Card */}
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">
              توزيع حالات المدعوين
            </h2>
            <span className="text-[11px] text-zinc-500 tabular-nums">
              {totalGuests} إجمالي
            </span>
          </div>

          {totalGuests === 0 ? (
            <div className="py-8 text-center space-y-2.5 border border-dashed border-zinc-800 rounded-md bg-[#09090B]">
              <p className="text-xs text-zinc-400">
                لا توجد بيانات مدعوين مسجلة بعد
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'guest_new' })}
                className="h-7 px-3 rounded-md border border-zinc-800 bg-[#111114] text-xs text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                إضافة أول مدعو
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {distribution.map((item) => {
                const widthPct = Math.round((item.count / maxDist) * 100)
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-300">{item.label}</span>
                      <span className="text-zinc-400 tabular-nums whitespace-nowrap">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded bg-[#09090B] border border-zinc-800/80 overflow-hidden">
                      <div
                        className={`h-full ${item.color} transition-all`}
                        style={{
                          width: `${Math.max(widthPct, item.count > 0 ? 4 : 0)}%`,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Upcoming Events Table */}
        <div className="lg:col-span-2 rounded-lg border border-zinc-800 bg-[#111114] overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-100">
              المناسبات القادمة
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'events' })}
              className="text-xs text-[#D4A553] hover:text-[#F2CA74] transition-colors cursor-pointer"
            >
              عرض الكل
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-zinc-400">
                لم تقم بإنشاء أي مناسبة حتى الآن. ابدأ بإنشاء مناسبتك الأولى لتجهيز الدعوات الذكية.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'event_new' })}
                className="h-8 px-3.5 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إنشاء مناسبة الآن</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {upcomingEvents.map((ev) => {
                const evGuests = guests.filter((g) => g.event_id === ev.id).length
                return (
                  <div
                    key={ev.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-zinc-900/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-md border border-zinc-800 bg-[#09090B] overflow-hidden flex items-center justify-center shrink-0">
                        {ev.cover_image ? (
                          <img
                            src={ev.cover_image}
                            alt={ev.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <img
                            src="/logo.png"
                            alt="أرحبوا"
                            className="w-5 h-5 object-contain opacity-80"
                          />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-medium text-zinc-100 truncate">
                          {ev.title}
                        </div>
                        <div className="text-xs text-zinc-500 truncate">
                          {formatArabicDate(ev.event_date)} • {ev.location}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400 tabular-nums whitespace-nowrap px-2 py-1 rounded bg-[#09090B] border border-zinc-800">
                        {evGuests} مدعو
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate({ name: 'invite', code: ev.id })}
                        className="h-7 px-2.5 rounded-md border border-zinc-800 bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        عرض الدعوة
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ name: 'event_edit', eventId: ev.id })
                        }
                        className="h-7 px-2.5 rounded-md border border-zinc-800 bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
                      >
                        تعديل
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
