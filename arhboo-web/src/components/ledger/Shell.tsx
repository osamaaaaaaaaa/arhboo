import React, { useState } from 'react'
import type { AppRoute, UserProfile } from '../../types'
import './ledger.css'

const SECTIONS: { key: AppRoute['name']; label: string }[] = [
  { key: 'overview', label: 'نظرة عامة' },
  { key: 'events', label: 'المناسبات' },
  { key: 'studio', label: 'استوديو الدعوات' },
  { key: 'guests', label: 'قائمة الضيوف' },
  { key: 'plans', label: 'باقات الاشتراك' },
]

interface ShellProps {
  active: AppRoute['name']
  onNavigate: (route: AppRoute) => void
  user: UserProfile
  eventsCount: number
  guestsCount: number
  onSignOut: () => void
  children: React.ReactNode
}

export const Shell: React.FC<ShellProps> = ({
  active,
  onNavigate,
  user,
  eventsCount,
  guestsCount,
  onSignOut,
  children,
}) => {
  const [menu, setMenu] = useState(false)

  const nav = (key: AppRoute['name']) => {
    setMenu(false)
    if (key === 'events' || key === 'overview' || key === 'studio' || key === 'guests' || key === 'plans') {
      onNavigate({ name: key } as AppRoute)
    }
  }

  const Nav = (
    <nav className="ldg-nav">
      {SECTIONS.map((s) => (
        <button
          key={s.key}
          type="button"
          className={s.key === active ? 'on' : ''}
          onClick={() => nav(s.key)}
        >
          <i />
          {s.label}
          {s.key === 'events' && eventsCount > 0 && <b>{eventsCount}</b>}
          {s.key === 'guests' && guestsCount > 0 && <b>{guestsCount}</b>}
        </button>
      ))}
    </nav>
  )

  return (
    <div className="ldg" dir="rtl">
      <aside className="ldg-side">
        <div className="ldg-brand">
          أرحبوا
          <small>مكتب المناسبات</small>
        </div>
        {Nav}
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

      <div className="ldg-mobile-top">
        <div className="ldg-brand">أرحبوا</div>
        <button type="button" onClick={() => setMenu(true)} aria-label="القائمة">
          القائمة
        </button>
      </div>

      {menu && (
        <div className="ldg-sheet" dir="rtl">
          <div className="ldg-head" style={{ marginBottom: 24 }}>
            <div className="ldg-brand">
              أرحبوا
              <small>مكتب المناسبات</small>
            </div>
            <button type="button" className="ldg-quiet" onClick={() => setMenu(false)}>
              إغلاق
            </button>
          </div>
          {Nav}
          <div className="ldg-side-foot" style={{ marginTop: 28 }}>
            {user.name}
            <br />
            <button type="button" onClick={onSignOut}>
              تسجيل الخروج
            </button>
          </div>
        </div>
      )}

      <main className="ldg-main">{children}</main>
    </div>
  )
}
