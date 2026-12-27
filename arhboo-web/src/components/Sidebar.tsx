import React from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Users,
} from 'lucide-react'
import type { AppRoute, UserProfile } from '../types'

interface SidebarProps {
  route: AppRoute
  onNavigate: (route: AppRoute) => void
  collapsed: boolean
  onToggleCollapse: () => void
  user: UserProfile
  onSignOut: () => void
  eventsCount: number
  guestsCount: number
}

interface NavGroup {
  label: string
  items: {
    key: AppRoute['name']
    label: string
    icon: React.FC<{ className?: string }>
    target: AppRoute
    badge?: 'events' | 'guests'
  }[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'لوحة القيادة',
    items: [
      {
        key: 'overview',
        label: 'نظرة عامة',
        icon: LayoutDashboard,
        target: { name: 'overview' },
      },
    ],
  },
  {
    label: 'إدارة المناسبات',
    items: [
      {
        key: 'events',
        label: 'المناسبات',
        icon: CalendarDays,
        target: { name: 'events' },
        badge: 'events',
      },
      {
        key: 'studio',
        label: 'استوديو الدعوات',
        icon: Palette,
        target: { name: 'studio' },
      },
    ],
  },
  {
    label: 'المدعوون والاشتراكات',
    items: [
      {
        key: 'guests',
        label: 'قائمة الضيوف',
        icon: Users,
        target: { name: 'guests' },
        badge: 'guests',
      },
      {
        key: 'plans',
        label: 'باقات الاشتراك',
        icon: CreditCard,
        target: { name: 'plans' },
      },
    ],
  },
]

export const Sidebar: React.FC<SidebarProps> = ({
  route,
  onNavigate,
  collapsed,
  onToggleCollapse,
  user,
  onSignOut,
  eventsCount,
  guestsCount,
}) => {
  const isRouteActive = (key: AppRoute['name']) => {
    if (route.name === key) return true
    if (
      key === 'events' &&
      (route.name === 'event_new' || route.name === 'event_edit')
    ) {
      return true
    }
    if (key === 'guests' && route.name === 'guest_new') {
      return true
    }
    return false
  }

  return (
    <aside
      className={`shrink-0 border-l border-zinc-800 bg-[#111114] flex flex-col justify-between transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div>
        {/* Brand Header */}
        <div className="h-14 px-3 border-b border-zinc-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md border border-[#D4A553]/40 bg-[#171613] p-1 flex items-center justify-center shrink-0">
              <img
                src="/logo.png"
                alt="أرحبوا"
                className="w-full h-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div
                  className="text-base font-bold text-[#FAF4EC] leading-none truncate"
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  أرحبوا
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                  منصة الدعوات الذكية
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
            className="w-7 h-7 rounded-md border border-zinc-800 bg-[#09090B] text-zinc-400 hover:text-zinc-100 hover:border-zinc-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <PanelRightOpen className="w-3.5 h-3.5" />
            ) : (
              <PanelRightClose className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="p-2.5 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-zinc-500">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isRouteActive(item.key)
                const badgeVal =
                  item.badge === 'events'
                    ? eventsCount
                    : item.badge === 'guests'
                    ? guestsCount
                    : undefined

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onNavigate(item.target)}
                    title={collapsed ? item.label : undefined}
                    className={`relative w-full h-8 px-2.5 rounded-md flex items-center justify-between gap-2 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'text-[#F2CA74]'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70'
                    } ${collapsed ? 'justify-center px-0' : ''}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-[#171613] border border-[#D4A553]/35"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#F2CA74]' : 'text-zinc-500'
                        }`}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {!collapsed && badgeVal !== undefined && badgeVal > 0 && (
                      <span
                        className={`relative z-10 px-1.5 py-0.5 rounded text-[10px] tabular-nums ${
                          active
                            ? 'bg-[#F2CA74]/15 text-[#F2CA74]'
                            : 'bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        {badgeVal}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Account & Sign Out */}
      <div className="p-2.5 border-t border-zinc-800 space-y-2">
        {!collapsed && (
          <div className="px-2.5 py-2 rounded-md bg-[#09090B] border border-zinc-800/80 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-[#171613] border border-[#D4A553]/35 text-[#F2CA74] text-xs font-bold flex items-center justify-center shrink-0">
              {(user.name || user.email || 'أ').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-200 truncate">
                {user.name || user.email || 'حسابي'}
              </div>
              <div className="text-[10px] text-zinc-500 truncate">
                {user.role === 'super_admin' || user.role === 'admin'
                  ? 'مدير المنصة'
                  : 'منظم مناسبات'}
              </div>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onSignOut}
          title={collapsed ? 'تسجيل الخروج' : undefined}
          className={`w-full h-8 px-2.5 rounded-md text-xs text-zinc-400 hover:text-red-400 hover:bg-red-950/20 flex items-center gap-2 transition-colors cursor-pointer ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          {!collapsed && <span>تسجيل الخروج</span>}
        </button>
      </div>
    </aside>
  )
}
