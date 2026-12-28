import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { backendClient } from './lib/backend'
import { buildInviteUrl, mapEventGuestRow } from './lib/formatters'
import type {
  AppRoute,
  EventRecord,
  GuestRecord,
  GuestStatus,
  InvitationDesignConfig,
  SubscriptionPlan,
  UserProfile,
  UserRole,
} from './types'
import { ToastContainer, type ToastItem } from './components/ui/Toast'

// Route-level code splitting: a guest opening an invite, a landing visitor,
// and a signed-in host each download only the screens they actually use
// (the door scanner's jsqr, for example, ships only with the Door chunk).
const Sidebar = lazy(() =>
  import('./components/Sidebar').then((m) => ({ default: m.Sidebar }))
)
const LoginGate = lazy(() =>
  import('./components/LoginGate').then((m) => ({ default: m.LoginGate }))
)
const LedgerOverview = lazy(() =>
  import('./pages/ledger/Overview').then((m) => ({ default: m.Overview }))
)
const EventsPage = lazy(() =>
  import('./pages/EventsPage').then((m) => ({ default: m.EventsPage }))
)
const EventDetail = lazy(() =>
  import('./pages/ledger/EventDetail').then((m) => ({ default: m.EventDetail }))
)
const Door = lazy(() =>
  import('./pages/ledger/Door').then((m) => ({ default: m.Door }))
)
const GuestsPage = lazy(() =>
  import('./pages/GuestsPage').then((m) => ({ default: m.GuestsPage }))
)
const GuestFormPage = lazy(() =>
  import('./pages/GuestFormPage').then((m) => ({ default: m.GuestFormPage }))
)
const StudioPage = lazy(() =>
  import('./pages/StudioPage').then((m) => ({ default: m.StudioPage }))
)
const PlansPage = lazy(() =>
  import('./pages/PlansPage').then((m) => ({ default: m.PlansPage }))
)
const GuestInvitePage = lazy(() =>
  import('./pages/GuestInvitePage').then((m) => ({ default: m.GuestInvitePage }))
)
const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
)

const RouteFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center" role="status">
    <div className="flex items-center gap-2.5 text-sm text-[#C4BAA9]">
      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
      <span>جاري التحميل...</span>
    </div>
  </div>
)

const ALLOWED_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'host',
  'client',
  'organizer',
]

function getInitialRoute(): AppRoute {
  // Canonical invite route: /invite/<token>
  const path = window.location.pathname.replace(/\/+$/, '')
  const pathMatch = /^\/invite\/([^/]+)$/.exec(path)
  if (pathMatch) {
    return { name: 'invite', code: decodeURIComponent(pathMatch[1]) }
  }
  // Links already sent use /?invite=<code>; keep them working.
  const params = new URLSearchParams(window.location.search)
  const inviteCode = params.get('invite')
  if (inviteCode) {
    return { name: 'invite', code: inviteCode }
  }
  return { name: 'overview' }
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [showLoginScreen, setShowLoginScreen] = useState(false)

  const [events, setEvents] = useState<EventRecord[]>([])
  const [guests, setGuests] = useState<GuestRecord[]>([])
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [activePlanCode, setActivePlanCode] = useState<string | null>(null)
  const [dataLoading, setDataLoading] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const pushToast = useCallback(
    (message: string, type: ToastItem['type'] = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000)
      setToasts((prev) => [...prev, { id, message, type }])
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3000)
    },
    []
  )

  // Load public subscription plans for LandingPage & PlansPage
  useEffect(() => {
    backendClient
      .from('subscription_plans')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(({ data }) => {
        if (data) {
          setPlans(data as SubscriptionPlan[])
        }
      })
  }, [])

  const verifySessionAndRole = useCallback(async () => {
    setAuthLoading(true)
    setAuthError(null)
    try {
      const {
        data: { session },
      } = await backendClient.auth.getSession()

      if (!session?.user) {
        setUser(null)
        setAuthLoading(false)
        return
      }

      const authUser = session.user
      let role: UserRole =
        (authUser.user_metadata?.role as UserRole) || 'host'
      let displayName: string | null =
        (authUser.user_metadata?.name as string) || null

      const { data: profileRow } = await backendClient
        .from('users')
        .select('id, name, phone, email, role, created_at')
        .eq('id', authUser.id)
        .maybeSingle()

      if (profileRow) {
        role = (profileRow.role as UserRole) || role
        displayName = profileRow.name || displayName
      }

      if (!ALLOWED_ROLES.includes(role)) {
        await backendClient.auth.signOut()
        setUser(null)
        setAuthError('حسابك لا يملك صلاحية الوصول إلى بوابة الإدارة')
        setAuthLoading(false)
        return
      }

      setUser({
        id: authUser.id,
        name: displayName,
        phone: profileRow?.phone || null,
        email: authUser.email || profileRow?.email || null,
        role,
        created_at: profileRow?.created_at,
      })
    } catch {
      setUser(null)
    } finally {
      setAuthLoading(false)
    }
  }, [])

  const loadWorkspaceData = useCallback(async (userId: string) => {
    setDataLoading(true)
    try {
      const [eventsRes, subRes] = await Promise.all([
        backendClient
          .from('events')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        backendClient
          .from('user_subscriptions')
          .select('plan_id, status, subscription_plans(code)')
          .eq('user_id', userId)
          .in('status', ['trialing', 'active'])
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      ])

      const loadedEvents = (eventsRes.data as EventRecord[]) || []
      setEvents(loadedEvents)

      if (subRes.data) {
        const planMeta = (subRes.data as unknown as { subscription_plans?: { code?: string } })
          .subscription_plans
        setActivePlanCode(planMeta?.code || null)
      } else {
        setActivePlanCode(null)
      }

      if (loadedEvents.length > 0) {
        const eventIds = loadedEvents.map((e) => e.id)
        const { data: guestsData } = await backendClient
          .from('event_guests')
          .select('*')
          .in('event_id', eventIds)
          .order('created_at', { ascending: false })
        setGuests(
          ((guestsData as Record<string, unknown>[]) || []).map(mapEventGuestRow)
        )
      } else {
        setGuests([])
      }
    } finally {
      setDataLoading(false)
    }
  }, [])

  useEffect(() => {
    verifySessionAndRole()
    const {
      data: { subscription },
    } = backendClient.auth.onAuthStateChange(() => {
      verifySessionAndRole()
    })
    return () => subscription.unsubscribe()
  }, [verifySessionAndRole])

  useEffect(() => {
    if (user) {
      loadWorkspaceData(user.id)
    } else {
      setEvents([])
      setGuests([])
      setActivePlanCode(null)
    }
  }, [user, loadWorkspaceData])

  // Coming back from a guest's own invitation must show what the guest just did
  useEffect(() => {
    if (user && route.name !== 'invite') loadWorkspaceData(user.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.name])

  // Realtime sync for guest RSVPs and mobile gate check-ins
  useEffect(() => {
    if (!user) return
    const channel = backendClient
      .channel(`arhboo-guests-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'event_guests' },
        () => {
          loadWorkspaceData(user.id)
        }
      )
      .subscribe()

    return () => {
      backendClient.removeChannel(channel)
    }
  }, [user, loadWorkspaceData])

  const handleSignOut = async () => {
    await backendClient.auth.signOut()
    setUser(null)
    setShowLoginScreen(false)
    setRoute({ name: 'overview' })
  }

  const handleSaveEvent = async (
    payload: Omit<EventRecord, 'id' | 'created_at'> & { id?: string }
  ) => {
    if (payload.id) {
      const { id, ...rest } = payload
      const { data, error } = await backendClient
        .from('events')
        .update({
          title: rest.title,
          description: rest.description,
          event_date: rest.event_date,
          location: rest.location,
          status: rest.status,
          category: rest.category || 'wedding',
          cover_image: rest.cover_image || null,
          map_url: rest.map_url || null,
          design_config: rest.design_config || {},
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      setEvents((prev) =>
        prev.map((e) => (e.id === id ? (data as EventRecord) : e))
      )
    } else {
      const { data, error } = await backendClient
        .from('events')
        .insert({
          user_id: payload.user_id,
          title: payload.title,
          description: payload.description,
          event_date: payload.event_date,
          location: payload.location,
          status: payload.status,
          category: payload.category || 'wedding',
          cover_image: payload.cover_image || null,
          map_url: payload.map_url || null,
          design_config: payload.design_config || {},
        })
        .select()
        .single()

      if (error) throw error
      setEvents((prev) => [data as EventRecord, ...prev])
      pushToast('تم إنشاء المناسبة ونشرها بنجاح')
    }
    setRoute({ name: 'events' })
  }

  const handleDeleteEvent = async (eventId: string) => {
    await backendClient.from('events').delete().eq('id', eventId)
    setEvents((prev) => prev.filter((e) => e.id !== eventId))
    setGuests((prev) => prev.filter((g) => g.event_id !== eventId))
    pushToast('تم حذف المناسبة بنجاح', 'info')
  }

  const handleSaveGuest = async (
    payload: Omit<GuestRecord, 'id' | 'created_at'>
  ) => {
    const linkToken = payload.invite_token || payload.qr_code
    const inviteUrl = buildInviteUrl(window.location.origin, linkToken)
    const { data, error } = await backendClient
      .from('event_guests')
      .insert({
        event_id: payload.event_id,
        owner_user_id: user?.id,
        full_name: payload.name,
        phone: payload.phone,
        companions_allowed: payload.companions_count,
        companions_confirmed: 0,
        qr_code: payload.qr_code,
        invite_token: payload.invite_token || null,
        invitation_url: inviteUrl,
        guest_status: payload.status,
        rsvp_status: payload.status,
        tier: payload.tier || 'friends',
      })
      .select()
      .single()

    if (error) throw error
    setGuests((prev) => [
      mapEventGuestRow(data as Record<string, unknown>),
      ...prev,
    ])
    pushToast('تم إضافة المدعو وإصدار بطاقة الدخول بنجاح')
    setRoute({ name: 'guests' })
  }

  const handleUpdateGuestStatus = async (
    guestId: string,
    status: GuestStatus
  ) => {
    setGuests((prev) =>
      prev.map((g) => (g.id === guestId ? { ...g, status } : g))
    )
    await backendClient
      .from('event_guests')
      .update({
        rsvp_status: status === 'attended' ? 'confirmed' : status,
        guest_status: status,
        is_checked_in: status === 'attended',
      })
      .eq('id', guestId)
  }

  const handleDeleteGuest = async (guestId: string) => {
    await backendClient.from('event_guests').delete().eq('id', guestId)
    setGuests((prev) => prev.filter((g) => g.id !== guestId))
  }

  const makeToken = () => {
    const bytes = new Uint8Array(24)
    window.crypto.getRandomValues(bytes)
    let binary = ''
    bytes.forEach((b) => {
      binary += String.fromCharCode(b)
    })
    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  }

  const handleBulkAddGuests = async (
    eventId: string,
    rows: { name: string; phone: string }[]
  ): Promise<number> => {
    if (!user || rows.length === 0) return 0
    const payload = rows.map((r) => {
      const digits = r.phone.replace(/[^0-9]/g, '')
      const phone = r.phone.startsWith('+')
        ? r.phone
        : digits
        ? `+20${digits.replace(/^0+/, '')}`
        : ''
      const qr = `ARH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      const token = makeToken()
      return {
        event_id: eventId,
        owner_user_id: user.id,
        full_name: r.name,
        phone,
        companions_allowed: 0,
        companions_confirmed: 0,
        qr_code: qr,
        invite_token: token,
        invitation_url: buildInviteUrl(window.location.origin, token),
        guest_status: 'pending',
        rsvp_status: 'pending',
        tier: 'friends',
      }
    })
    const { data, error } = await backendClient.from('event_guests').insert(payload).select()
    if (error) throw error
    setGuests((prev) => [
      ...((data as Record<string, unknown>[] | null) || []).map(mapEventGuestRow),
      ...prev,
    ])
    return data?.length ?? 0
  }

  const handleCheckIn = async (guestId: string): Promise<{ at: string | null; already: boolean }> => {
    const guest = guests.find((g) => g.id === guestId)
    if (!guest) return { at: null, already: false }
    if (guest.status === 'attended') {
      return { at: guest.checked_in_at || null, already: true }
    }
    const at = new Date().toISOString()
    const { error } = await backendClient
      .from('event_guests')
      .update({ is_checked_in: true, checked_in_at: at, guest_status: 'attended' })
      .eq('id', guestId)
    if (error) throw error
    setGuests((prev) =>
      prev.map((g) =>
        g.id === guestId ? { ...g, status: 'attended' as GuestStatus, checked_in_at: at } : g
      )
    )
    return { at, already: false }
  }

  const handleSaveDesign = async (
    eventId: string,
    config: InvitationDesignConfig
  ) => {
    const { data, error } = await backendClient
      .from('events')
      .update({
        cover_image: config.coverImage || null,
        design_config: config,
        updated_at: new Date().toISOString(),
      })
      .eq('id', eventId)
      .select()
      .single()

    if (!error && data) {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? (data as EventRecord) : ev))
      )
      pushToast('تم حفظ تصميم الدعوة بنجاح')
    }
  }

  const handleSubscribePlan = async (plan: SubscriptionPlan) => {
    if (!user) return
    const now = new Date()
    const endsAt =
      plan.interval === 'monthly'
        ? new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())
        : plan.interval === 'yearly'
        ? new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())
        : null

    await backendClient
      .from('user_subscriptions')
      .update({
        status: 'canceled',
        canceled_at: now.toISOString(),
        updated_at: now.toISOString(),
      })
      .eq('user_id', user.id)
      .in('status', ['trialing', 'active'])

    const { error } = await backendClient.from('user_subscriptions').insert({
      user_id: user.id,
      plan_id: plan.id,
      status: plan.price === 0 ? 'trialing' : 'active',
      starts_at: now.toISOString(),
      ends_at: endsAt?.toISOString() || null,
      provider: 'manual',
      auto_renew: false,
      amount_paid: plan.price,
      currency: plan.currency,
      metadata: { source: 'web_portal', plan_code: plan.code },
    })

    if (!error) {
      setActivePlanCode(plan.code)
      pushToast(`تم تفعيل ${plan.name} بنجاح`)
    }
  }

  // Public Guest Invitation Experience
  if (route.name === 'invite') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <GuestInvitePage
        code={route.code}
        events={events}
        guests={guests}
        isAuthenticated={Boolean(user)}
          onBackToDashboard={() => {
            window.history.replaceState({}, '', '/')
            setRoute({ name: 'overview' })
          }}
        />
      </Suspense>
    )
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs text-zinc-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>جاري التحقق من الجلسة...</span>
        </div>
      </div>
    )
  }

  if (!user) {
    if (showLoginScreen) {
      return (
        <Suspense fallback={<RouteFallback />}>
          <LoginGate
            authError={authError}
            onBackHome={() => setShowLoginScreen(false)}
          />
        </Suspense>
      )
    }
    return (
      <Suspense fallback={<RouteFallback />}>
        <LandingPage
          plans={plans}
          onOpenLogin={() => setShowLoginScreen(true)}
        />
      </Suspense>
    )
  }

  const guestCounts = guests.reduce<Record<string, number>>((acc, g) => {
    acc[g.event_id] = (acc[g.event_id] || 0) + 1
    return acc
  }, {})

  const navigate = (next: AppRoute) => {
    setRoute(next)
    setMobileNavOpen(false)
  }

  const routeBreadcrumb = (() => {
    switch (route.name) {
      case 'overview':
        return 'لوحة القيادة / نظرة عامة'
      case 'events':
        return 'إدارة المناسبات / جميع المناسبات'
      case 'event_new':
        return 'إدارة المناسبات / إنشاء مناسبة'
      case 'event_edit':
        return 'إدارة المناسبات / تعديل مناسبة'
      case 'guests':
        return 'المدعوون / قائمة الضيوف'
      case 'guest_new':
        return 'المدعوون / إضافة مدعو'
      case 'studio':
        return 'إدارة المناسبات / استوديو الدعوات'
      case 'plans':
        return 'الاشتراكات / الباقات'
      default:
        return 'أرحبوا'
    }
  })()

  return (
    <div className="ldg">
      <div className="hidden md:flex">
        <Suspense fallback={null}>
        <Sidebar
          route={route}
          onNavigate={navigate}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          user={user}
          onSignOut={handleSignOut}
          eventsCount={events.length}
          guestsCount={guests.length}
        />
        </Suspense>
      </div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden ldg-drawer">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 flex">
            <Suspense fallback={null}>
            <Sidebar
              route={route}
              onNavigate={navigate}
              collapsed={false}
              onToggleCollapse={() => setMobileNavOpen(false)}
              user={user}
              onSignOut={handleSignOut}
              eventsCount={events.length}
              guestsCount={guests.length}
            />
            </Suspense>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Executive Topbar (Desktop + Mobile) */}
        <header className="ldg-topbar sticky top-0 z-30 h-12 px-4 md:px-[52px] border-b border-[rgba(233,229,221,.14)] bg-[#0A0A0A] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[10px] tracking-[.14em] text-[#7C7770] truncate">
              {routeBreadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {route.name !== 'event_new' && (
              <button
                type="button"
                onClick={() => navigate({ name: 'event_new' })}
                className="text-[12.5px] text-[#E9E5DD] border-b border-[#C9A25B] pb-1 hover:text-white transition-colors cursor-pointer"
              >
                + مناسبة جديدة
              </button>
            )}
          </div>
        </header>

        <header className="ldg-mtop">
          <button
            type="button"
            className="ldg-menu"
            onClick={() => setMobileNavOpen(true)}
            aria-label="القائمة"
          >
            ☰
          </button>
          <div className="ldg-mtop-brand">
            أرحبوا
            <small>مكتب المناسبات</small>
          </div>
          <div className="ldg-mtop-actions">
            <button type="button" onClick={() => setMobileNavOpen(true)}>
              {user.name}
            </button>
            <button type="button" onClick={handleSignOut}>
              خروج
            </button>
          </div>
        </header>

        <main className="ldg-main flex-1 px-4 md:px-[52px] py-8 w-full">
          {dataLoading ? (
            <div className="py-20 flex items-center justify-center gap-2 text-xs text-[#7C7770]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل بيانات المناسبات...</span>
            </div>
          ) : (
            <div
              key={route.name + ('eventId' in route ? route.eventId : '')}
              className="animate-fade-up"
            >
                <Suspense fallback={<RouteFallback />}>
                {route.name === 'overview' && (
                  <LedgerOverview events={events} guests={guests} onNavigate={navigate} />
                )}

                {(route.name === 'events' || route.name === 'event_new' || route.name === 'event_edit') && (
                  <EventsPage
                    events={events}
                    guestCounts={guestCounts}
                    onNavigate={navigate}
                    onDeleteEvent={handleDeleteEvent}
                    onSave={handleSaveEvent}
                    userId={user.id}
                    openNew={route.name === 'event_new'}
                    openEditId={route.name === 'event_edit' ? route.eventId : undefined}
                    guestsByEvent={guests.reduce<Record<string, { confirmed: number; declined: number; attended: number }>>(
                      (acc, g) => {
                        const cur = acc[g.event_id] || { confirmed: 0, declined: 0, attended: 0 }
                        if (g.status === 'confirmed') cur.confirmed += 1
                        if (g.status === 'declined') cur.declined += 1
                        if (g.status === 'attended') cur.attended += 1
                        acc[g.event_id] = cur
                        return acc
                      },
                      {}
                    )}
                  />
                )}

                {route.name === 'event' && (() => {
                  const ev = events.find((e) => e.id === route.eventId)
                  return ev ? (
                    <EventDetail event={ev} guests={guests} onNavigate={navigate} />
                  ) : (
                    <p className="ldg-empty">المناسبة دي مش موجودة.</p>
                  )
                })()}

                {route.name === 'door' && (
                  <Door
                    events={events}
                    guests={guests}
                    initialEventId={route.eventId}
                    onCheckIn={handleCheckIn}
                    onNavigateEvents={() => navigate({ name: 'event_new' })}
                  />
                )}

                {route.name === 'guests' && (
                  <GuestsPage
                    events={events}
                    guests={guests}
                    onNavigate={navigate}
                    onUpdateStatus={handleUpdateGuestStatus}
                    onDeleteGuest={handleDeleteGuest}
                    onBulkAdd={handleBulkAddGuests}
                  />
                )}

                {route.name === 'guest_new' && (
                  <GuestFormPage
                    events={events}
                    onBack={() => navigate({ name: 'guests' })}
                    onSave={handleSaveGuest}
                  />
                )}

                {route.name === 'studio' && (
                  <StudioPage
                    userId={user.id}
                    events={events}
                    onSaveDesign={handleSaveDesign}
                    onNavigate={navigate}
                  />
                )}

                {route.name === 'plans' && (
                  <PlansPage
                    plans={plans}
                    activePlanCode={activePlanCode}
                    onSubscribe={handleSubscribePlan}
                  />
                )}
              </Suspense>
            </div>
          )}
        </main>
      </div>
      <nav className="ldg-bottomnav" aria-label="التنقل">
        {([
          { k: 'overview', l: 'النظرة' },
          { k: 'events', l: 'المناسبات' },
          { k: 'guests', l: 'الضيوف' },
          { k: 'door', l: 'البوابة' },
        ] as { k: AppRoute['name']; l: string }[]).map((it) => (
          <button
            key={it.k}
            type="button"
            className={route.name === it.k || (it.k === 'events' && route.name.startsWith('event')) ? 'on' : ''}
            onClick={() => navigate({ name: it.k } as AppRoute)}
          >
            <i />
            {it.l}
          </button>
        ))}
      </nav>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default App
