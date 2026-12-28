import React from 'react'
import type { AppRoute, UserProfile } from '../types'
import './ledger/ledger.css'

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

const SECTIONS: { key: AppRoute['name']; label: string }[] = [
  { key: 'overview', label: 'نظرة عامة' },
  { key: 'events', label: 'المناسبات' },
  { key: 'studio', label: 'استوديو الدعوات' },
  { key: 'guests', label: 'قائمة الضيوف' },
  { key: 'door', label: 'بوابة الاستقبال' },
  { key: 'plans', label: 'باقات الاشتراك' },
]

export const Sidebar: React.FC<SidebarProps> = ({
  route,
  onNavigate,
  user,
  onSignOut,
  eventsCount,
  guestsCount,
}) => (
  <aside className="ldg-side">
    <div className="ldg-brand">
      أرحبوا
      <small>مكتب المناسبات</small>
    </div>

    <nav className="ldg-nav">
      {SECTIONS.map((s) => (
        <button
          key={s.key}
          type="button"
          className={route.name === s.key ? 'on' : ''}
          onClick={() => onNavigate({ name: s.key } as AppRoute)}
        >
          <i />
          {s.label}
          {s.key === 'events' && eventsCount > 0 && <b>{eventsCount}</b>}
          {s.key === 'guests' && guestsCount > 0 && <b>{guestsCount}</b>}
        </button>
      ))}
    </nav>

    <div className="ldg-side-foot">
      {user.name}
      <br />
      منظم مناسبات
      <br />
      <button type="button" onClick={onSignOut}>
        تسجيل الخروج
      </button>
    </div>
  </aside>
)
