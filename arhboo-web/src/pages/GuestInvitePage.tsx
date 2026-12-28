import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { backendClient } from '../lib/backend'
import { downloadCalendarFile } from '../lib/formatters'
import type {
  EventRecord,
  GuestRecord,
  GuestStatus,
  GuestTier,
  MemoryNote,
} from '../types'
import './zari.css'
import '../templates/templates.css'
import { resolveTemplate, BUILTIN_TEMPLATES } from '../templates'

/* the couple's initials for the monogram: «حفل زفاف مريم وفيصل» -> م, ف */
function coupleInitials(title: string): string[] {
  const stripped = title
    .replace(/^(حفل\s+)?(زفاف|خطوبة|عقد\s+قران|قران|فرح|حنة)\s+/u, '')
    .trim()
  const letter = (w: string) => (w.match(/[\u0621-\u064A]/u) || [''])[0]
  const parts = stripped
    .split(/\s+و(?=[\u0621-\u064A])|\s+and\s+|\s*[&+]\s*/u)
    .map((x) => x.trim())
    .filter(Boolean)
  if (parts.length >= 2) return [letter(parts[0]), letter(parts[1])].filter(Boolean)
  const words = stripped.split(/\s+/).filter((w) => /[\u0621-\u064A]/.test(w))
  if (words.length >= 2) return [letter(words[0]), letter(words[1])].filter(Boolean)
  if (words.length === 1) return [letter(words[0])].filter(Boolean)
  return []
}


interface GuestInvitePageProps {
  code: string
  events: EventRecord[]
  guests: GuestRecord[]
  isAuthenticated: boolean
  onBackToDashboard: () => void
}

const HOSPITALITY: { value: string; label: string }[] = [
  { value: 'standard', label: 'ضيافة عربية' },
  { value: 'vegetarian', label: 'ضيافة نباتية' },
  { value: 'no_nuts', label: 'حساسية مكسرات' },
  { value: '', label: 'بدون تفضيلات' },
]

const HOSPITALITY_VALUES = HOSPITALITY.map((o) => o.value)
const normalizeHospitality = (v: string | null | undefined) =>
  v && HOSPITALITY_VALUES.includes(v) ? v : ''

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
const toArabicDigits = (value: string) => value.replace(/\d/g, (d) => AR_DIGITS[Number(d)])
const pad = (n: number) => toArabicDigits(String(n).padStart(2, '0'))

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const GuestInvitePage: React.FC<GuestInvitePageProps> = ({
  code,
  events,
  guests,
  isAuthenticated,
  onBackToDashboard,
}) => {
  const [loading, setLoading] = useState(true)
  const [remoteGuest, setRemoteGuest] = useState<GuestRecord | null>(null)
  const [remoteEvent, setRemoteEvent] = useState<EventRecord | null>(null)
  const [memories, setMemories] = useState<MemoryNote[]>([])

  const startOpen =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('open') === '1'
  const [armed, setArmed] = useState(false)
  const [opened, setOpened] = useState(startOpen)
  const [changing, setChanging] = useState(false)
  const [entryCopied, setEntryCopied] = useState(false)
  const [wishNote, setWishNote] = useState<'sent' | 'error' | null>(null)
  const [coverGone, setCoverGone] = useState(startOpen)

  const [rsvpStatus, setRsvpStatus] = useState<GuestStatus>('pending')
  const [companions, setCompanions] = useState(0)
  const [hospitality, setHospitality] = useState('')
  const [rsvpSaving, setRsvpSaving] = useState(false)
  const [rsvpError, setRsvpError] = useState<string | null>(null)

  const [wishName, setWishName] = useState('')
  const [wishMessage, setWishMessage] = useState('')
  const [sendingWish, setSendingWish] = useState(false)

  const [countdown, setCountdown] = useState({ d: 0, h: 0, m: 0, s: 0 })
  const [nameLen, setNameLen] = useState(760)

  const nameRef = useRef<SVGTextElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)

  const propGuest = guests.find((g) => g.qr_code === code || g.id === code) || null
  const propEvent =
    events.find((e) => e.id === code) ||
    (propGuest ? events.find((e) => e.id === propGuest.event_id) : undefined) ||
    null

  const activeGuest = propGuest || remoteGuest
  const matchedEvent = propEvent || remoteEvent
  const guestName = activeGuest?.name || ''
  const allowedCompanions = Math.max(0, activeGuest?.companions_count ?? 0)

  /* ---------- data ---------- */
  useEffect(() => {
    let cancelled = false

    const resolveInvitation = async () => {
      setLoading(true)
      try {
        // One token, one guest: the backend resolves this link to exactly one
        // record, and only while the event is published.
        const { data, error } = await backendClient.rpc('get_invite', { p_token: code })
        if (cancelled) return

        if (!error && data) {
          const payload = data as {
            guest: {
              id: string
              name: string
              status: GuestStatus
              companions_allowed: number
              companions_confirmed: number
              hospitality_note: string | null
              qr_code: string
              invite_token: string
              tier: GuestTier
              checked_in: boolean
            }
            event: Record<string, unknown>
            memories: MemoryNote[]
          }

          setRemoteGuest({
            id: payload.guest.id,
            event_id: String(payload.event.id),
            name: payload.guest.name,
            phone: '',
            companions_count: payload.guest.companions_allowed ?? 0,
            qr_code: payload.guest.qr_code,
            invite_token: payload.guest.invite_token,
            status: payload.guest.checked_in ? 'attended' : payload.guest.status,
            tier: payload.guest.tier,
            hospitality_note: payload.guest.hospitality_note,
          })
          setRemoteEvent(payload.event as unknown as EventRecord)
          setMemories(payload.memories || [])
          setRsvpStatus(payload.guest.status)
          setCompanions(payload.guest.companions_confirmed ?? 0)
          setHospitality(normalizeHospitality(payload.guest.hospitality_note))
          setWishName(payload.guest.name)
          return
        }

        // Signed-in host looking at their own invitation from the dashboard.
        if (propGuest && propEvent) {
          setRemoteGuest(propGuest)
          setRemoteEvent(propEvent)
          setRsvpStatus(propGuest.status)
          setCompanions(propGuest.companions_count)
          setHospitality(normalizeHospitality(propGuest.hospitality_note))
          setWishName(propGuest.name)
          const { data: memRows } = await backendClient
            .from('event_memories')
            .select('*')
            .eq('event_id', propEvent.id)
            .order('created_at', { ascending: false })
          if (!cancelled && memRows) setMemories(memRows as MemoryNote[])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    resolveInvitation()
    return () => {
      cancelled = true
    }
  }, [code, propEvent, propGuest])

  /* ---------- countdown ---------- */
  useEffect(() => {
    if (!matchedEvent) return
    const target = new Date(matchedEvent.event_date).getTime()
    const tick = () => {
      const diff = Math.max(0, target - Date.now())
      setCountdown({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff / 3600000) % 24),
        m: Math.floor((diff / 60000) % 60),
        s: Math.floor((diff / 1000) % 60),
      })
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [matchedEvent?.event_date, matchedEvent])

  /* ---------- stitch length: estimate the glyph outline once the font is in ---------- */
  useEffect(() => {
    const el = nameRef.current
    if (!el) return
    const measure = () => {
      try {
        const box = el.getBBox()
        if (!box.width) return
        const est = Math.round((box.width + box.height) * 2.15 + 90)
        setNameLen(Math.max(360, Math.min(2400, est)))
      } catch {
        /* keep the default */
      }
    }
    measure()
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {})
  }, [guestName])

  /* ---------- section reveals ---------- */
  useEffect(() => {
    const nodes = rootRef.current?.querySelectorAll<HTMLElement>('.reveal')
    if (!nodes?.length) return
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('in'))
      return
    }
    // Arm the hidden state only now that we know we can reveal it again.
    setArmed(true)
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in')
            io.unobserve(entry.target)
          }
        })
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    )
    nodes.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [loading, matchedEvent, activeGuest])

  /* ---------- actions ---------- */
  const openInvitation = useCallback(() => {
    if (opened) return
    setOpened(true)
    if (prefersReducedMotion()) {
      setCoverGone(true)
      window.scrollTo({ top: 0 })
      return
    }
    window.setTimeout(() => {
      setCoverGone(true)
      window.scrollTo({ top: 0 })
    }, 460)
  }, [opened])

  const handleRsvp = async (nextStatus: GuestStatus) => {
    if (rsvpSaving) return
    setRsvpSaving(true)
    setRsvpError(null)

    const token = activeGuest?.invite_token || code
    try {
      const { data, error } = await backendClient.rpc('submit_rsvp', {
        p_token: token,
        p_status: nextStatus,
        p_companions: companions,
        p_note: hospitality,
      })
      if (error) {
        setRsvpError('تعذر حفظ ردكم الآن، حاولوا مرة أخرى بعد لحظة.')
        return
      }
      const result = data as {
        ok: boolean
        status?: GuestStatus
        companions_confirmed?: number
        error?: string
      } | null
      if (!result?.ok) {
        setRsvpError(
          result?.error === 'event_not_open'
            ? 'المناسبة غير مفتوحة لاستقبال الردود حالياً.'
            : 'تعذر حفظ الرد، تأكدوا من صحة رابط الدعوة.'
        )
        return
      }
      const settled = result.status || nextStatus
      setRsvpStatus(settled)
      // Declining stores zero companions; keep the guest's own count so
      // confirming again restores it instead of silently dropping to zero.
      if (settled === 'confirmed') {
        setCompanions(result.companions_confirmed ?? companions)
      }
    } catch {
      setRsvpError('تعذر حفظ ردكم الآن، حاولوا مرة أخرى بعد لحظة.')
    } finally {
      setRsvpSaving(false)
    }
  }

  const handleAddWish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!wishMessage.trim() || !matchedEvent || sendingWish) return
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
        setWishMessage('')
        setWishNote('sent')
      } else {
        setWishNote('error')
      }
    } catch {
      setWishNote('error')
    } finally {
      setSendingWish(false)
    }
  }

  const copyEntryNumber = async () => {
    const value = activeGuest?.qr_code
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setEntryCopied(true)
      window.setTimeout(() => setEntryCopied(false), 2000)
    } catch {
      /* selection still works */
    }
  }

  const coverName = guestName || matchedEvent?.title || 'دعوة خاصة'

  const tplMemo = useMemo(() => {
    const preview = new URLSearchParams(window.location.search).get('tpl')
    if (preview) {
      const hit = BUILTIN_TEMPLATES.find((t) => t.id === preview)
      if (hit) return hit
    }
    return resolveTemplate(matchedEvent?.design_config)
  }, [matchedEvent])
  const tpl = tplMemo

  const answered = rsvpStatus === 'confirmed' || rsvpStatus === 'attended'
  const unanswered = !answered && rsvpStatus !== 'declined'

  /* ---------- derived copy ---------- */
  const dateLine = useMemo(() => {
    if (!matchedEvent) return { greg: '', hijri: '', time: '' }
    const d = new Date(matchedEvent.event_date)
    const fmt = (opts: Intl.DateTimeFormatOptions, loc: string) => {
      try {
        return new Intl.DateTimeFormat(loc, opts).format(d)
      } catch {
        return ''
      }
    }
    return {
      greg: fmt(
        { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
        'ar-SA-u-ca-gregory-nu-arab'
      ),
      hijri: fmt(
        { day: 'numeric', month: 'long', year: 'numeric' },
        'ar-SA-u-ca-islamic-umalqura-nu-arab'
      ),
      time: fmt({ hour: '2-digit', minute: '2-digit' }, 'ar-SA-u-nu-arab'),
    }
  }, [matchedEvent])

  const venue = useMemo(() => {
    const raw = matchedEvent?.location || ''
    const [hall, ...rest] = raw.split('—')
    return { hall: hall.trim(), city: rest.join('—').trim() }
  }, [matchedEvent?.location])

  const mapsUrl =
    matchedEvent?.map_url ||
    `https://maps.google.com/?q=${encodeURIComponent(matchedEvent?.location || '')}`

  const design = matchedEvent?.design_config
  const signature = design?.hostSignature || ''

  if (loading && !matchedEvent) {
    return (
      <div className="zari">
        <div className="sheet">
          <section className="cover">
            <div className="halo" />
            <div className="nameWrap">
              <p className="kick">{tpl.copy.kicker}</p>
              <svg className="stitchName" viewBox="0 0 300 84" aria-hidden="true" />
            </div>
          </section>
        </div>
      </div>
    )
  }

  if (!matchedEvent) {
    return (
      <div className="zari">
        <div className="sheet">
          <div className="missing">
            <h1>الدعوة غير متاحة</h1>
            <p>تأكدوا من صحة رابط الدعوة المرسل إليكم، أو تواصلوا مع صاحب المناسبة.</p>
            <button type="button" onClick={onBackToDashboard}>
              العودة للرئيسية
            </button>
          </div>
        </div>
      </div>
    )
  }

  const eventTitle = matchedEvent.title
  const monogram = coupleInitials(eventTitle)

  const tplVars: React.CSSProperties = {
    ...(tpl.vars as React.CSSProperties),
    fontFamily: tpl.fonts.body,
    ...(tpl.kind === 'custom'
      ? ({
          '--tpl-bg': (tpl as unknown as { background?: string }).background
            ? `url("${(tpl as unknown as { background?: string }).background}")`
            : 'none',
          '--tpl-display': tpl.fonts.display,
          '--tpl-scrim': 'linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,.55))',
        } as React.CSSProperties)
      : {}),
  }

  return (
    <div
      className={`zari${armed ? ' armed' : ''}${opened ? ' opened' : ''}`}
      data-tpl={tpl.layout}
      data-tplid={tpl.id}
      style={tplVars}
      ref={rootRef}
    >
      <div className="sheet">
        <div className="grain" />
        <div className="dust" aria-hidden="true">
          <i /><i /><i /><i /><i /><i />
        </div>

        {!coverGone && (
          <section className={`cover${opened ? ' open' : ''}`}>
            <div className="halo" />
            <svg
              className="frameS"
              viewBox="0 0 354 800"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="1"
                y="1"
                width="352"
                height="798"
                stroke="rgba(212,165,83,.30)"
                strokeWidth="1"
                strokeDasharray="5 7"
              />
            </svg>
            <div className="brandT">أرحبوا · {tpl.name}</div>

            <svg className="medallion" viewBox="0 0 100 100" fill="none" aria-hidden="true">
              <circle cx="50" cy="50" r="47" stroke="rgba(212,165,83,.42)" strokeWidth="1" strokeDasharray="4 5" />
              <path d="M50 6 94 50 50 94 6 50Z" stroke="rgba(242,202,116,.55)" strokeWidth="1" strokeDasharray="4 4" />
              <path d="M19 19h62v62H19Z" stroke="rgba(242,202,116,.55)" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="50" cy="50" r="17" stroke="rgba(242,202,116,.8)" strokeWidth="1" strokeDasharray="3 3" />
            </svg>

            <div className="nameWrap">
              {tpl.layout === 'paper' && (
                <div className="mono" aria-hidden="true">
                  {monogram.length > 1 ? (
                    <>
                      <span>{monogram[0]}</span>
                      <span className="monoJoin" />
                      <span>{monogram[1]}</span>
                    </>
                  ) : (
                    <span>{monogram[0] ?? '❖'}</span>
                  )}
                </div>
              )}
              <p className="kick">{tpl.copy.kicker}</p>
              <svg
                className="stitchName"
                viewBox="0 0 300 84"
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label={coverName}
                key={coverName}
              >
                <defs>
                  <mask id="zari-sew-mask" maskUnits="userSpaceOnUse">
                    <text
                      ref={nameRef}
                      className="maskText"
                      x="150"
                      y="60"
                      textAnchor="middle"
                      style={
                        {
                          '--len': nameLen,
                          animationDuration: `${Math.max(2.2, nameLen / 190).toFixed(2)}s`,
                        } as React.CSSProperties
                      }
                    >
                      {coverName}
                    </text>
                  </mask>
                </defs>
                {tpl.layout === 'stitch' && (
                  <text className="ghost" x="150" y="60" textAnchor="middle">
                    {coverName}
                  </text>
                )}
                <text className="thread" x="150" y="60" textAnchor="middle" mask="url(#zari-sew-mask)">
                  {coverName}
                </text>
              </svg>
              <div className="under" />
              {tpl.layout === 'paper' && <p className="cName">{coverName}</p>}
              <p className="evname">{eventTitle}</p>
              <p className="evsub">
                {dateLine.greg} · {dateLine.time}
                <br />
                {matchedEvent.location}
              </p>
            </div>

            <svg className="threadSvg" viewBox="0 0 390 844" fill="none" aria-hidden="true">
              <path d="M378 26 C 356 128, 306 196, 334 292 C 352 352, 340 420, 335 462" />
              <path d="M335 462 L 314 486" stroke="rgba(250,244,236,.8)" strokeWidth="1.5" strokeDasharray="none" />
              <circle cx="337" cy="459" r="2" stroke="rgba(250,244,236,.8)" strokeWidth=".9" />
            </svg>

            <svg className="threadWide" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
              <path className="w1" d="M1432 18 C 1330 168, 1210 232, 1078 320 C 986 382, 940 418, 906 452" />
              <path className="w2" d="M906 452 L 884 476" stroke="rgba(250,244,236,.8)" strokeWidth="1.5" />
              <circle className="w3" cx="908" cy="449" r="2" stroke="rgba(250,244,236,.8)" strokeWidth=".9" />
            </svg>
            <button
              type="button"
              className="coverBtn"
              onClick={openInvitation}
              aria-label="افتح الدعوة"
            />
            <div
              className="tapHint"
              style={
                tpl.layout === 'image'
                  ? { position: 'relative', bottom: 'auto' }
                  : undefined
              }
            >
              {tpl.copy.openHint}
              <em>{tpl.copy.openSub}</em>
            </div>
          </section>
        )}

        <main>
          <div className="colMain">
          <div className="plate">
          <div className="head reveal in">
            {tpl.layout === 'paper' && (
              <div className="mono" aria-hidden="true">
                {monogram.length > 1 ? (
                  <>
                    <span>{monogram[0]}</span>
                    <span className="monoJoin" />
                    <span>{monogram[1]}</span>
                  </>
                ) : (
                  <span>{monogram[0] ?? '❖'}</span>
                )}
              </div>
            )}
            <p className="k">{tpl.copy.welcome}</p>
            <h1>{eventTitle}</h1>
            <div className="u" />
            <p className="dt">
              {dateLine.greg}
              <br />
              {dateLine.hijri ? `${dateLine.hijri}هـ · ` : ''}
              <b>{dateLine.time}</b>
            </p>
          </div>

          <div className="guest reveal">
            <p className="to">{tpl.copy.guestLine || 'دعوة مُخيَّطة لك'}</p>
            <p className="nm">{coverName}</p>
          </div>

          <div className="patch reveal">
            <span className="lbl">المكان</span>
            <p>{venue.hall || matchedEvent.location}</p>
            {venue.city && <p>{venue.city}</p>}
          </div>
          </div>
          </div>

          <div className="colSide">
          <div className="sec reveal">
            <div className="t">
              <span>العد التنازلي</span>
              <i />
            </div>
            <div className="cd">
              <div>
                <b>{pad(countdown.d)}</b>
                <s>يوم</s>
              </div>
              <div>
                <b>{pad(countdown.h)}</b>
                <s>ساعة</s>
              </div>
              <div>
                <b>{pad(countdown.m)}</b>
                <s>دقيقة</s>
              </div>
              <div>
                <b>{pad(countdown.s)}</b>
                <s>ثانية</s>
              </div>
            </div>
            <div className="btnRow">
              <a className="btn" href={mapsUrl} target="_blank" rel="noreferrer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.6" />
                </svg>
                الموقع على الخريطة
              </a>
              <button type="button" className="btn" onClick={() => downloadCalendarFile(matchedEvent)}>
                أضف الموعد للتقويم
              </button>
            </div>
          </div>

          <div className="sec reveal rsvpSec">
            <div className="t">
              <span>تأكيد الحضور</span>
              <i />
            </div>

            {(unanswered || changing) && (
              <div className="rsvp">
                <button
                  type="button"
                  className={`yes${answered ? ' on' : ''}`}
                  onClick={() => {
                    setChanging(false)
                    handleRsvp('confirmed')
                  }}
                  disabled={rsvpSaving}
                >
                  {tpl.copy.rsvpYes}
                </button>
                <button
                  type="button"
                  className={`no${rsvpStatus === 'declined' ? ' on' : ''}`}
                  onClick={() => {
                    setChanging(false)
                    handleRsvp('declined')
                  }}
                  disabled={rsvpSaving}
                >
                  {tpl.copy.rsvpNo}
                </button>
              </div>
            )}

            {answered && !changing && (
              <div className="confirmPanel">
                <p className="cpHead">تم تسجيل حضورك</p>
                <p className="cpLine">رقمك محفوظ، وهنأكده على البوابة.</p>
                <div className="entry">
                  <span className="entryLbl">رقم الدخول</span>
                  <button
                    type="button"
                    className="entryNo"
                    onClick={copyEntryNumber}
                    title="اضغط للنسخ"
                  >
                    {activeGuest?.qr_code || '—'}
                  </button>
                  <span className="entryNote">
                    {entryCopied ? 'تم النسخ' : 'احتفظ بالرقم ده، بيتأكد على البوابة.'}
                  </span>
                </div>
                <button type="button" className="changeBtn" onClick={() => setChanging(true)}>
                  غيّر الرد
                </button>
              </div>
            )}

            {rsvpStatus === 'declined' && !changing && (
              <div className="confirmPanel declined">
                <p className="cpHead">تم إبلاغ العروسين. هنفتقدك.</p>
                <button type="button" className="changeBtn" onClick={() => setChanging(true)}>
                  غيّر الرد
                </button>
              </div>
            )}

            {answered && !changing && (
              <div className="row">
                <span>عدد المرافقين</span>
                <div className="step">
                  <button
                    type="button"
                    onClick={() => setCompanions((c) => Math.max(0, c - 1))}
                    disabled={rsvpSaving || companions <= 0}
                    aria-label="أنقص"
                  >
                    −
                  </button>
                  <b className={companions === 0 ? 'zero' : ''}>
                    {companions === 0 ? 'بدون مرافقين' : toArabicDigits(String(companions))}
                  </b>
                  <button
                    type="button"
                    onClick={() => setCompanions((c) => Math.min(allowedCompanions, c + 1))}
                    disabled={rsvpSaving || companions >= allowedCompanions}
                    aria-label="زد"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {answered && !changing && (
              <div className="prefs">
                <div className="prefsHead">
                  <span>تفضيلات الضيافة</span>
                  <em>اختياري</em>
                </div>
                <div className="chips">
                  {HOSPITALITY.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={hospitality === opt.value}
                      onClick={() => setHospitality(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {rsvpError && <p className="feedback err">{rsvpError}</p>}
          </div>

          {activeGuest && rsvpStatus === 'confirmed' && !changing && (
            <div className="pass reveal">
              <div>
                <p className="t">{tpl.copy.passLabel}</p>
                <p className="code">{activeGuest.qr_code}</p>
                {activeGuest.tier === 'vip' && <span className="tier">كبار الشخصيات</span>}
                <p className="note">
                  أبرزها على البوابة.
                </p>
              </div>
              <div className="qr">
                <QRCodeSVG value={activeGuest.qr_code} size={104} level="M" bgColor="#FAF4EC" fgColor="#191307" />
              </div>
            </div>
          )}

          </div>

          <div className="sec wall reveal">
            <div className="t">
              <span>بارك للعروسين</span>
              <i />
            </div>
            <form className="field" onSubmit={handleAddWish}>
              <input
                value={wishMessage}
                onChange={(e) => setWishMessage(e.target.value)}
                placeholder="اكتب رسالتك…"
                aria-label="تهنئتك"
                maxLength={400}
              />
              <button className="send" type="submit" disabled={!wishMessage.trim() || sendingWish}>
                أرسل
              </button>
            </form>
            {wishNote === 'sent' && <p className="feedback ok">وصلت. شكرًا لك.</p>}
            {wishNote === 'error' && <p className="feedback err">ما وصلتش. جرّب تاني.</p>}
            {memories.map((m) => (
              <div className="wish" key={m.id}>
                <p>{m.message}</p>
                <span>{m.guest_name}</span>
              </div>
            ))}
          </div>

          <footer>
            <div className="x">✦ ✦ ✦</div>
            <p>
              ندعوكم لمشاركتنا فرحة العمر،
              <br />
              فحضوركم وتشريفكم هو أجمل هدية.
            </p>
            {signature && <div className="sig">{signature}</div>}
            <div className="bz">{tpl.copy.footer}</div>
            {isAuthenticated && (
              <button
                type="button"
                onClick={onBackToDashboard}
                style={{
                  marginTop: 18,
                  background: 'transparent',
                  border: '1px dashed rgba(212,165,83,.3)',
                  color: 'var(--dim)',
                  fontSize: 9,
                  padding: '6px 12px',
                  cursor: 'pointer',
                }}
              >
                عودة للوحة التحكم
              </button>
            )}
          </footer>
        </main>
      </div>
    </div>
  )
}
