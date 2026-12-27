import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Menu } from 'lucide-react'
import { backendClient } from './lib/backend'
import { mapEventGuestRow } from './lib/formatters'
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
import { LoginGate } from './components/LoginGate'
import { Sidebar } from './components/Sidebar'
import { ToastContainer, type ToastItem } from './components/ui/Toast'
import { OverviewPage } from './pages/OverviewPage'
import { EventsPage } from './pages/EventsPage'
import { EventFormPage } from './pages/EventFormPage'
import { GuestsPage } from './pages/GuestsPage'
import { GuestFormPage } from './pages/GuestFormPage'
import { StudioPage } from './pages/StudioPage'
import { PlansPage } from './pages/PlansPage'
import { GuestInvitePage } from './pages/GuestInvitePage'
import { LandingPage } from './pages/LandingPage'

const ALLOWED_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'host',
  'client',
  'organizer',
]

function getInitialRoute(): AppRoute {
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
    const inviteUrl = `${window.location.origin}/?invite=${payload.qr_code}`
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
      <GuestInvitePage
        code={route.code}
        events={events}
        guests={guests}
        isAuthenticated={Boolean(user)}
        onBackToDashboard={() => {
          window.history.replaceState({}, '', window.location.pathname)
          setRoute({ name: 'overview' })
        }}
        onUpdateGuestRsvp={async (
          guestId,
          status,
          companionsCount,
          hospitalityNote
        ) => {
          setGuests((prev) =>
            prev.map((g) =>
              g.id === guestId
                ? {
                    ...g,
                    status,
                    companions_count: companionsCount,
                    hospitality_note: hospitalityNote,
                  }
                : g
            )
          )
          await backendClient
            .from('event_guests')
            .update({
              rsvp_status: status,
              guest_status: status,
              companions_confirmed: companionsCount,
              hospitality_note: hospitalityNote,
            })
            .eq('id', guestId)
        }}
      />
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
        <LoginGate
          authError={authError}
          onBackHome={() => setShowLoginScreen(false)}
        />
      )
    }
    return (
      <LandingPage
        plans={plans}
        onOpenLogin={() => setShowLoginScreen(true)}
      />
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
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      <div className="hidden md:flex">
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
      </div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 flex">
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
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Executive Topbar (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 h-14 px-4 md:px-7 border-b border-zinc-800 bg-[#111114]/95 backdrop-blur-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="h-8 w-8 rounded-md border border-zinc-800 bg-[#09090B] flex items-center justify-center text-zinc-300 md:hidden"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs font-medium text-zinc-400 truncate">
              {routeBreadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {route.name !== 'event_new' && (
              <button
                type="button"
                onClick={() => navigate({ name: 'event_new' })}
                className="h-8 px-3 rounded-md border border-[#D4A553]/40 bg-[#171613] text-xs font-medium text-[#F2CA74] hover:border-[#F2CA74] transition-colors cursor-pointer"
              >
                + مناسبة جديدة
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 max-w-6xl w-full mx-auto">
          {dataLoading ? (
            <div className="py-20 flex items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل بيانات المناسبات...</span>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={route.name + ('eventId' in route ? route.eventId : '')}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                {route.name === 'overview' && (
                  <OverviewPage
                    events={events}
                    guests={guests}
                    onNavigate={navigate}
                  />
                )}

                {route.name === 'events' && (
                  <EventsPage
                    events={events}
                    guestCounts={guestCounts}
                    onNavigate={navigate}
                    onDeleteEvent={handleDeleteEvent}
                  />
                )}

                {route.name === 'event_new' && (
                  <EventFormPage
                    userId={user.id}
                    onBack={() => navigate({ name: 'events' })}
                    onSave={handleSaveEvent}
                  />
                )}

                {route.name === 'event_edit' && (
                  <EventFormPage
                    userId={user.id}
                    initialEvent={events.find((e) => e.id === route.eventId)}
                    onBack={() => navigate({ name: 'events' })}
                    onSave={handleSaveEvent}
                  />
                )}

                {route.name === 'guests' && (
                  <GuestsPage
                    events={events}
                    guests={guests}
                    onNavigate={navigate}
                    onUpdateStatus={handleUpdateGuestStatus}
                    onDeleteGuest={handleDeleteGuest}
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
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>
      <ToastContainer toasts={toasts} />
    </div>
  )
}

export default App
