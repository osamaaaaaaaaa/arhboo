import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Music,
  QrCode,
  Send,
  Sparkles,
  VolumeX,
  XCircle,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { backendClient } from '../lib/backend'
import { downloadCalendarFile, mapEventGuestRow } from '../lib/formatters'
import type {
  EventRecord,
  GuestRecord,
  GuestStatus,
  InvitationDesignConfig,
  MemoryNote,
} from '../types'

interface GuestInvitePageProps {
  code: string
  events: EventRecord[]
  guests: GuestRecord[]
  isAuthenticated: boolean
  onBackToDashboard: () => void
  onUpdateGuestRsvp?: (
    guestId: string,
    status: GuestStatus,
    companionsCount: number,
    hospitalityNote: string
  ) => Promise<void>
}

const ZariCorner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    className={`pointer-events-none select-none text-[#E5B966]/40 ${className}`}
  >
    <path d="M12 12H92M12 12V92" stroke="currentColor" strokeWidth="1.2" />
    <path
      d="M20 20H72M20 20V72"
      stroke="currentColor"
      strokeWidth="0.9"
      strokeDasharray="3 3"
    />
    <path
      d="M12 12L44 44M28 12L12 28M52 12L12 52"
      stroke="currentColor"
      strokeWidth="0.9"
    />
    <rect
      x="17"
      y="17"
      width="10"
      height="10"
      transform="rotate(45 22 22)"
      stroke="currentColor"
      strokeWidth="1"
    />
  </svg>
)

const ZariDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`}>
    <span className="h-px w-20 bg-gradient-to-r from-transparent via-[#D4A553]/60 to-[#F2CA74]" />
    <span className="text-[#F2CA74] text-xs tracking-widest">◆</span>
    <span className="h-px w-20 bg-gradient-to-l from-transparent via-[#D4A553]/60 to-[#F2CA74]" />
  </div>
)

const HOSPITALITY_LABELS: { value: string; label: string }[] = [
  { value: 'standard', label: 'الضيافة العربية المعتادة' },
  { value: 'vip', label: 'مجلس كبار الشخصيات' },
  { value: 'vegetarian', label: 'ضيافة نباتية خاصة' },
  { value: 'no_nuts', label: 'تنبيه حساسية المكسرات' },
]

const DEFAULT_DESIGN: InvitationDesignConfig = {
  theme: 'obsidian',
  welcomeTitle: 'بكل الود والتقدير نتشرف بدعوتكم',
  hostSignature: 'الداعي',
  showCountdown: true,
  enableRsvp: true,
  enableMemoryWall: true,
  enableSmartPass: true,
}

export const GuestInvitePage: React.FC<GuestInvitePageProps> = ({
  code,
  events,
  guests,
  isAuthenticated,
  onBackToDashboard,
  onUpdateGuestRsvp,
}) => {
  const [loading, setLoading] = useState(true)
  const [remoteGuest, setRemoteGuest] = useState<GuestRecord | null>(null)
  const [remoteEvent, setRemoteEvent] = useState<EventRecord | null>(null)

  const propGuest = guests.find((g) => g.qr_code === code || g.id === code) || null
  const activeGuest = propGuest || remoteGuest

  const propEvent =
    events.find((e) => e.id === code) ||
    (activeGuest ? events.find((e) => e.id === activeGuest.event_id) : undefined) ||
    null

  const matchedEvent = propEvent || remoteEvent

  const [isOpened, setIsOpened] = useState(false)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const chimeIntervalRef = useRef<number | null>(null)

  const [rsvpStatus, setRsvpStatus] = useState<GuestStatus>(
    activeGuest?.status || 'pending'
  )
  const [companions, setCompanions] = useState<number>(
    activeGuest?.companions_count || 0
  )
  const [hospitality, setHospitality] = useState<string>(
    activeGuest?.hospitality_note || 'standard'
  )
  const [rsvpSaved, setRsvpSaved] = useState(false)
  const [addressCopied, setAddressCopied] = useState(false)

  const [memories, setMemories] = useState<MemoryNote[]>([])
  const [wishName, setWishName] = useState(activeGuest?.name || '')
  const [wishMessage, setWishMessage] = useState('')
  const [sendingWish, setSendingWish] = useState(false)

  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  })

  useEffect(() => {
    let cancelled = false

    const resolveInvitation = async () => {
      setLoading(true)
      try {
        if (propEvent) {
          const { data: memRows } = await backendClient
            .from('event_memories')
            .select('*')
            .eq('event_id', propEvent.id)
            .order('created_at', { ascending: false })
          if (!cancelled && memRows) {
            setMemories(memRows as MemoryNote[])
          }
          return
        }

        const { data: guestRow } = await backendClient
          .from('event_guests')
          .select('*')
          .eq('qr_code', code)
          .maybeSingle()

        if (cancelled) return

        let targetEventId: string | null = null
        if (guestRow) {
          const g = mapEventGuestRow(guestRow as Record<string, unknown>)
          setRemoteGuest(g)
          setRsvpStatus(g.status)
          setCompanions(g.companions_count)
          if (g.hospitality_note) setHospitality(g.hospitality_note)
          setWishName(g.name)
          targetEventId = g.event_id
        } else {
          targetEventId = code
        }

        const isUuid =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            targetEventId || ''
          )

        if (targetEventId && isUuid) {
          const { data: evRow } = await backendClient
            .from('events')
            .select('*')
            .eq('id', targetEventId)
            .maybeSingle()

          if (!cancelled && evRow) {
            setRemoteEvent(evRow as EventRecord)
            const { data: memRows } = await backendClient
              .from('event_memories')
              .select('*')
              .eq('event_id', (evRow as EventRecord).id)
              .order('created_at', { ascending: false })
            if (!cancelled && memRows) {
              setMemories(memRows as MemoryNote[])
            }
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    resolveInvitation()
    return () => {
      cancelled = true
    }
  }, [code, propEvent])

  useEffect(() => {
    if (!matchedEvent) return
    const updateTimer = () => {
      const target = new Date(matchedEvent.event_date).getTime()
      const diff = Math.max(0, target - Date.now())
      setCountdown({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      })
    }
    updateTimer()
    const id = window.setInterval(updateTimer, 1000)
    return () => window.clearInterval(id)
  }, [matchedEvent?.event_date])

  const stopAmbientAudio = () => {
    if (chimeIntervalRef.current) {
      window.clearInterval(chimeIntervalRef.current)
      chimeIntervalRef.current = null
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {})
      audioCtxRef.current = null
    }
    setMusicPlaying(false)
  }

  const startAmbientAudio = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const notes = [220.0, 277.18, 329.63, 440.0, 493.88]
      let idx = 0

      const playSoftNote = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = notes[idx % notes.length]
        idx += 1
        gain.gain.setValueAtTime(0.001, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 0.45)
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.5)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 2.6)
      }

      playSoftNote()
      chimeIntervalRef.current = window.setInterval(playSoftNote, 2800)
      setMusicPlaying(true)
    } catch {
      setMusicPlaying(false)
    }
  }

  useEffect(() => {
    return () => stopAmbientAudio()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0A] text-[#F5EFE6] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-xs text-[#D4A553]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>جاري تجهيز بطاقة الدعوة...</span>
        </div>
      </div>
    )
  }

  if (!matchedEvent) {
    return (
      <div className="min-h-screen bg-[#0B0B0A] text-[#F5EFE6] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-2xl border border-[#D4A553]/30 bg-[#131311] p-8 text-center space-y-5">
          <img
            src="/logo.png"
            alt="شعار أرحبوا"
            className="w-14 h-14 mx-auto rounded-lg border border-[#D4A553]/35 p-1.5 bg-[#1A1916] object-contain"
          />
          <ZariDivider />
          <div className="space-y-2">
            <h1
              className="text-2xl font-bold text-[#FAF4EC]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              الدعوة غير متاحة
            </h1>
            <p className="text-xs text-[#A89F91] leading-relaxed">
              تأكد من صحة رابط الدعوة المرسل إليك، أو تواصل مع صاحب المناسبة.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="h-9 px-5 rounded-full border border-[#D4A553]/35 bg-[#0C0C0B] text-xs text-[#E8DFD1] hover:border-[#F2CA74] inline-flex items-center gap-1.5"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للرئيسية</span>
          </button>
        </div>
      </div>
    )
  }

  const design: InvitationDesignConfig = {
    ...DEFAULT_DESIGN,
    ...(matchedEvent.design_config || {}),
  }

  const handleOpenInvitation = () => {
    setIsOpened(true)
    startAmbientAudio()
  }

  const toggleMusic = () => {
    if (musicPlaying) {
      stopAmbientAudio()
    } else {
      startAmbientAudio()
    }
  }

  const handleRsvp = async (nextStatus: GuestStatus) => {
    setRsvpStatus(nextStatus)
    setRsvpSaved(true)
    if (activeGuest && onUpdateGuestRsvp) {
      await onUpdateGuestRsvp(activeGuest.id, nextStatus, companions, hospitality)
    } else if (activeGuest) {
      await backendClient
        .from('event_guests')
        .update({
          rsvp_status: nextStatus,
          guest_status: nextStatus,
          companions_confirmed: companions,
          hospitality_note: hospitality,
        })
        .eq('id', activeGuest.id)
    }
    window.setTimeout(() => setRsvpSaved(false), 2500)
  }

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(matchedEvent.location)
      setAddressCopied(true)
      window.setTimeout(() => setAddressCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!wishMessage.trim()) return
    setSendingWish(true)
    try {
      const { data } = await backendClient
        .from('event_memories')
        .insert({
          event_id: matchedEvent.id,
          guest_name: wishName.trim() || 'ضيف كريم',
          message: wishMessage.trim(),
        })
        .select()
        .single()

      if (data) {
        setMemories((prev) => [data as MemoryNote, ...prev])
      }
      setWishMessage('')
    } finally {
      setSendingWish(false)
    }
  }

  const eventDateObj = new Date(matchedEvent.event_date)
  const formattedDay = new Intl.DateTimeFormat('ar-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(eventDateObj)
  const formattedTime = new Intl.DateTimeFormat('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(eventDateObj)
  const numericDatePill = `${String(eventDateObj.getDate()).padStart(2, '0')} . ${String(
    eventDateObj.getMonth() + 1
  ).padStart(2, '0')} . ${eventDateObj.getFullYear()}`

  const mapsUrl =
    matchedEvent.map_url ||
    `https://maps.google.com/?q=${encodeURIComponent(matchedEvent.location)}`

  return (
    <div
      className="min-h-screen bg-[#0B0B0A] text-[#F5EFE6] relative selection:bg-[#F2CA74]/25"
      style={{ fontFamily: "'Tajawal', sans-serif" }}
    >
      {/* Royal Arhboo Cover Gate Overlay ("افتح الدعوة") */}
      {!isOpened && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090908] p-5 overflow-hidden">
          <ZariCorner className="w-28 h-28 sm:w-36 sm:h-36 absolute top-5 right-5" />
          <ZariCorner className="w-28 h-28 sm:w-36 sm:h-36 absolute bottom-5 left-5 rotate-180" />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#D4A553]/35 bg-[#131311] p-8 sm:p-10 text-center space-y-6">
            <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#D4A553]/15" />

            <div className="relative space-y-6">
              <div className="mx-auto w-20 h-20 rounded-t-full rounded-b-xl border border-[#D4A553]/45 bg-[#1A1916] p-2 flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="شعار أرحبوا"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="text-[11px] tracking-[0.22em] text-[#D4A553] font-medium">
                أرحبوا • دعوة تشريف خاصة
              </div>

              <ZariDivider />

              <div className="space-y-2">
                <h1
                  className="text-4xl sm:text-5xl font-bold text-[#FAF4EC]"
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  {matchedEvent.title}
                </h1>
                <p
                  className="text-lg italic text-[#D4A553]"
                  style={{ fontFamily: "'Cormorant Garamond', serif" }}
                >
                  {numericDatePill}
                </p>
              </div>

              {activeGuest && (
                <div className="rounded-lg border border-[#D4A553]/20 bg-[#0D0D0B] py-2.5 px-4 space-y-0.5">
                  <p className="text-[11px] text-[#A89F91]">مع خالص التقدير إلى</p>
                  <p className="text-sm font-semibold text-[#F2CA74]">
                    {activeGuest.name}
                  </p>
                </div>
              )}

              <div className="pt-1 space-y-3">
                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className="w-full h-11 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-sm font-bold tracking-wide hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                >
                  افتح الدعوة
                </button>

                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={onBackToDashboard}
                    className="text-xs text-[#9E9589] hover:text-[#F2CA74] transition-colors inline-flex items-center gap-1"
                  >
                    <ArrowRight className="w-3 h-3" />
                    <span>العودة للوحة التحكم</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isAuthenticated && (
        <div className="absolute top-4 left-4 z-30">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="h-8 px-3.5 rounded-full border border-[#D4A553]/30 bg-[#151513]/90 text-xs text-[#E8DFD1] hover:border-[#F2CA74] hover:text-[#F2CA74] flex items-center gap-1.5 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>لوحة التحكم</span>
          </button>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative min-h-[80vh] flex flex-col items-center justify-center text-center px-5 py-16 bg-gradient-to-b from-[#161512] via-[#10100E] to-[#0B0B0A] border-b border-[#D4A553]/15 overflow-hidden">
        <ZariCorner className="w-36 h-36 sm:w-48 sm:h-48 absolute top-6 right-4 sm:right-10" />
        <ZariCorner className="w-36 h-36 sm:w-48 sm:h-48 absolute bottom-6 left-4 sm:left-10 rotate-180" />

        <div className="relative z-10 max-w-xl mx-auto space-y-6">
          {design.coverImage || matchedEvent.cover_image ? (
            <div className="mx-auto w-40 h-40 sm:w-48 sm:h-48 rounded-t-full rounded-b-2xl p-1.5 border border-[#D4A553]/50 bg-[#161512] overflow-hidden">
              <img
                src={design.coverImage || matchedEvent.cover_image || ''}
                alt={matchedEvent.title}
                className="w-full h-full object-cover rounded-t-full rounded-b-xl"
              />
            </div>
          ) : (
            <div className="mx-auto w-24 h-24 rounded-t-full rounded-b-2xl border border-[#D4A553]/45 bg-[#171613] p-2.5 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="شعار أرحبوا"
                className="w-full h-full object-contain"
              />
            </div>
          )}

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#171613] border border-[#D4A553]/30 text-xs text-[#F2CA74]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{design.welcomeTitle}</span>
          </div>

          <h1
            className="text-5xl sm:text-6xl font-bold text-[#FAF4EC] leading-tight"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            {matchedEvent.title}
          </h1>

          <div className="inline-block px-6 py-1.5 rounded-full bg-[#171613] border border-[#D4A553]/35">
            <span
              className="text-base sm:text-lg tracking-[0.2em] text-[#F2CA74]"
              style={{ fontFamily: "'Cormorant Garamond', serif" }}
            >
              {numericDatePill}
            </span>
          </div>

          <div className="pt-5 flex flex-col items-center gap-1 text-xs text-[#9E9589]">
            <span>اسحب للأسفل</span>
            <ChevronDown className="w-4 h-4 animate-bounce text-[#F2CA74]" />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-5 py-14 space-y-16">
        {/* 1. Personalized Invitation Intro */}
        <section className="text-center space-y-5">
          <ZariDivider />
          <div className="space-y-2">
            <span className="text-xs font-medium tracking-widest text-[#D4A553]">
              أرحبوا • تشريف وحضور
            </span>
            {activeGuest && (
              <div className="text-sm text-[#B8AFA3]">
                دعوة كريمة موجهة إلى:{' '}
                <span className="font-semibold text-[#F2CA74]">
                  {activeGuest.name}
                </span>
              </div>
            )}
          </div>
          <p
            className="text-xl sm:text-2xl leading-relaxed text-[#EDE4D8] max-w-xl mx-auto"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            {matchedEvent.description ||
              'يسعدنا ويشرفنا دعوتكم لمشاركتنا أجمل لحظات حياتنا، فبوجودكم تكتمل فرحتنا.'}
          </p>
          <ZariDivider />
        </section>

        {/* 2. Countdown */}
        {design.showCountdown && (
          <section className="space-y-6 text-center">
            <div className="space-y-1">
              <p
                className="text-sm italic text-[#D4A553]"
                style={{ fontFamily: "'Cormorant Garamond', serif" }}
              >
                Until our big day
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#FAF4EC]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                العد التنازلي
              </h2>
            </div>

            <div className="grid grid-cols-4 gap-3 sm:gap-4 max-w-lg mx-auto">
              {[
                { label: 'يوم', value: countdown.days },
                { label: 'ساعة', value: countdown.hours },
                { label: 'دقيقة', value: countdown.minutes },
                { label: 'ثانية', value: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl border border-[#D4A553]/30 bg-[#151412] py-4 px-2"
                >
                  <div
                    className="text-2xl sm:text-3xl font-semibold text-[#F2CA74] tabular-nums"
                    style={{ fontFamily: "'Cormorant Garamond', serif" }}
                  >
                    {String(unit.value).padStart(2, '0')}
                  </div>
                  <div className="text-xs text-[#A89F91] mt-1">{unit.label}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Event Details Grid */}
        <section className="space-y-6">
          <div className="text-center space-y-1">
            <span className="text-xs text-[#D4A553]">الموعد والمكان</span>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#FAF4EC]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              تفاصيل الحفل
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { icon: Calendar, label: 'اليوم والتاريخ', value: formattedDay },
              { icon: Clock, label: 'الوقت', value: formattedTime },
              {
                icon: Building2,
                label: 'القاعة',
                value:
                  matchedEvent.location.split('—')[0]?.trim() ||
                  matchedEvent.location,
              },
              {
                icon: MapPin,
                label: 'العنوان',
                value: matchedEvent.location,
              },
            ].map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#D4A553]/25 bg-[#151412] p-4 text-center space-y-2.5"
                >
                  <div className="w-10 h-10 mx-auto rounded-full bg-gradient-to-br from-[#C8963E] to-[#F2CA74] text-[#14110B] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-[11px] text-[#A89F91]">{item.label}</div>
                  <div className="text-xs font-medium text-[#FAF4EC] leading-relaxed">
                    {item.value}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* 4. Smart RSVP + Royal Gate Pass (only when guest is present) */}
        {activeGuest && (design.enableRsvp || design.enableSmartPass) && (
          <section className="space-y-5">
            {design.enableRsvp && (
              <div className="rounded-2xl border border-[#D4A553]/30 bg-[#151412] p-6 sm:p-7 space-y-5">
                <div className="text-center space-y-1">
                  <span className="text-xs text-[#D4A553]">تأكيد الحضور</span>
                  <h2
                    className="text-2xl font-bold text-[#FAF4EC]"
                    style={{ fontFamily: "'Amiri', serif" }}
                  >
                    يسعدنا تأكيد تشريفكم
                  </h2>
                  {rsvpSaved && (
                    <p className="text-xs text-emerald-400 font-medium pt-1">
                      تم تسجيل ردكم بنجاح، أهلاً بكم
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#B8AFA3] block">
                      عدد المرافقين
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={companions}
                      onChange={(e) =>
                        setCompanions(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="w-full h-10 px-4 rounded-full bg-[#0C0C0B] border border-[#D4A553]/25 text-sm text-[#FAF4EC] tabular-nums focus:outline-none focus:border-[#F2CA74]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-[#B8AFA3] block">
                      تفضيلات الضيافة
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {HOSPITALITY_LABELS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setHospitality(opt.value)}
                          className={`h-8 px-3 rounded-full text-xs border transition-colors ${
                            hospitality === opt.value
                              ? 'bg-[#F2CA74] border-[#F2CA74] text-[#14110B] font-semibold'
                              : 'bg-[#0C0C0B] border-[#D4A553]/25 text-[#C8BFB3] hover:border-[#D4A553]/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRsvp('confirmed')}
                    className={`h-11 rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      rsvpStatus === 'confirmed'
                        ? 'bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B]'
                        : 'border border-[#D4A553]/35 bg-[#0C0C0B] text-[#FAF4EC] hover:border-[#F2CA74]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>تأكيد الحضور</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRsvp('declined')}
                    className={`h-11 rounded-full text-sm font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      rsvpStatus === 'declined'
                        ? 'bg-red-950/60 border border-red-800 text-red-200'
                        : 'border border-zinc-800 bg-[#0C0C0B] text-[#A89F91] hover:text-zinc-200'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>أعتذر عن الحضور</span>
                  </button>
                </div>
              </div>
            )}

            {design.enableSmartPass && rsvpStatus !== 'declined' && (
              <div className="relative rounded-2xl border border-[#D4A553]/45 bg-[#141310] p-6 flex flex-col sm:flex-row items-center justify-between gap-5 overflow-hidden">
                <div className="pointer-events-none absolute inset-2 rounded-xl border border-[#D4A553]/15" />

                <div className="relative z-10 space-y-2 text-center sm:text-right">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#F2CA74]">
                    <QrCode className="w-4 h-4" />
                    <span>بطاقة الدخول الملكية</span>
                  </div>
                  <p className="text-xs text-[#B8AFA3] max-w-xs leading-relaxed">
                    أبرز هذه البطاقة عند بوابة الاستقبال ليتم التحقق منها وتسجيل تشريفك فوراً.
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <span className="px-3 py-1 rounded-full bg-[#0C0C0B] border border-[#D4A553]/30 text-xs font-mono text-[#F2CA74]">
                      {activeGuest.qr_code}
                    </span>
                    {activeGuest.tier === 'vip' && (
                      <span className="px-2.5 py-1 rounded-full bg-[#F2CA74]/15 border border-[#F2CA74]/40 text-[11px] font-semibold text-[#F2CA74]">
                        كبار الشخصيات
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10 p-3 rounded-xl bg-white border-2 border-[#D4A553] shrink-0">
                  <QRCodeSVG
                    value={activeGuest.qr_code}
                    size={112}
                    fgColor="#14110B"
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {/* 5. Venue Card */}
        <section className="relative rounded-2xl border border-[#D4A553]/30 bg-[#151412] p-7 sm:p-9 text-center space-y-5 overflow-hidden">
          <ZariCorner className="w-24 h-24 absolute top-3 right-3 opacity-60" />
          <ZariCorner className="w-24 h-24 absolute bottom-3 left-3 rotate-180 opacity-60" />

          <div className="relative z-10 space-y-4">
            <span className="text-xs text-[#D4A553]">العنوان</span>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#FAF4EC]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              مكان الحفل
            </h2>
            <ZariDivider />

            <p className="text-sm font-medium text-[#E8DFD1]">
              {matchedEvent.location}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="h-10 px-6 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-105 transition-all"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>افتح اللوكيشن</span>
              </a>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="h-10 px-5 rounded-full border border-[#D4A553]/35 bg-[#0C0C0B] text-xs font-medium text-[#E8DFD1] hover:border-[#F2CA74] inline-flex items-center gap-1.5 transition-colors"
              >
                {addressCopied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#D4A553]" />
                )}
                <span>{addressCopied ? 'تم النسخ' : 'نسخ العنوان'}</span>
              </button>

              <button
                type="button"
                onClick={() => downloadCalendarFile(matchedEvent)}
                className="h-10 px-5 rounded-full border border-[#D4A553]/35 bg-[#0C0C0B] text-xs font-medium text-[#E8DFD1] hover:border-[#F2CA74] inline-flex items-center gap-1.5 transition-colors"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#D4A553]" />
                <span>إضافة للتقويم</span>
              </button>
            </div>
          </div>
        </section>

        {/* 6. Wishes Wall ("سجل التهاني") */}
        {design.enableMemoryWall && (
          <section className="rounded-2xl border border-[#D4A553]/30 bg-[#151412] p-6 sm:p-8 space-y-5">
            <div className="text-center space-y-1">
              <span className="text-xs text-[#D4A553]">سجل التهاني</span>
              <h2
                className="text-2xl font-bold text-[#FAF4EC]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                اتركوا لنا كلمة من القلب
              </h2>
            </div>

            <form onSubmit={handleAddMemory} className="space-y-3">
              <input
                type="text"
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                placeholder="اسمك الكريم"
                className="w-full h-10 px-4 rounded-full bg-[#0C0C0B] border border-[#D4A553]/25 text-xs text-[#FAF4EC] placeholder:text-[#7E766B] focus:outline-none focus:border-[#F2CA74]"
              />
              <textarea
                rows={3}
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
                placeholder="اكتب تهنئة أو ذكرى جميلة..."
                className="w-full p-4 rounded-2xl bg-[#0C0C0B] border border-[#D4A553]/25 text-xs text-[#FAF4EC] placeholder:text-[#7E766B] focus:outline-none focus:border-[#F2CA74] resize-none"
              />
              <div className="flex justify-center">
                <button
                  type="submit"
                  disabled={!wishMessage.trim() || sendingWish}
                  className="h-10 px-7 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-105 disabled:opacity-45 transition-all cursor-pointer"
                >
                  {sendingWish ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>إرسال التهنئة</span>
                </button>
              </div>
            </form>

            {memories.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[#D4A553]/15">
                {memories.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[#D4A553]/20 bg-[#0C0C0B] p-3.5 space-y-1"
                  >
                    <div className="text-xs font-semibold text-[#F2CA74]">
                      {m.guest_name}
                    </div>
                    <p className="text-xs text-[#C8BFB3] leading-relaxed">
                      {m.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 7. Closing Quote & Footer */}
        <footer className="text-center space-y-4 pt-4">
          <img
            src="/logo.png"
            alt="أرحبوا"
            className="w-10 h-10 mx-auto rounded-md opacity-85"
          />
          <ZariDivider />
          <p
            className="text-lg text-[#D5CCC0] max-w-md mx-auto"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            ندعوكم لمشاركتنا فرحة العمر، فحضوركم وتشريفكم هو أجمل هدية.
          </p>
          <div
            className="text-2xl font-bold text-[#F2CA74]"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            {design.hostSignature}
          </div>
          <div className="pt-4 border-t border-[#D4A553]/15 text-xs text-[#8C8377]">
            منصة أرحبوا للدعوات الذكية • {numericDatePill}
          </div>
        </footer>
      </main>

      {/* Floating Ambient Music Toggle */}
      <button
        type="button"
        onClick={toggleMusic}
        title={musicPlaying ? 'كتم الصوت' : 'تشغيل الصوت'}
        className="fixed bottom-5 right-5 z-40 h-10 px-4 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-xs font-bold flex items-center gap-2 hover:brightness-105 transition-all cursor-pointer"
      >
        {musicPlaying ? (
          <>
            <Music className="w-4 h-4" />
            <span>كتم الصوت</span>
          </>
        ) : (
          <>
            <VolumeX className="w-4 h-4" />
            <span>تشغيل الصوت</span>
          </>
        )}
      </button>
    </div>
  )
}
