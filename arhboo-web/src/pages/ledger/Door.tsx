import React, { useEffect, useMemo, useRef, useState } from 'react'
import jsQR from 'jsqr'
import type { EventRecord, GuestRecord } from '../../types'

interface Props {
  events: EventRecord[]
  guests: GuestRecord[]
  initialEventId?: string
  onCheckIn: (guestId: string) => Promise<{ at: string | null; already: boolean }>
  onNavigateEvents: () => void
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])
const timeOf = (iso: string | null) => {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-arab', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
  } catch {
    return ''
  }
}

/** The pass is read by a person at a door: spaces, dashes and case must not matter. */
const normalize = (v: string) => v.replace(/[\s\-_—–]/g, '').toUpperCase()

type Result =
  | { kind: 'idle' }
  | { kind: 'accepted'; guest: GuestRecord }
  | { kind: 'already'; guest: GuestRecord; at: string | null }
  | { kind: 'rejected'; code: string }
  | { kind: 'error' }

type Scanner = { stop: () => void }

export const Door: React.FC<Props> = ({ events, guests, initialEventId, onCheckIn, onNavigateEvents }) => {
  const [eventId, setEventId] = useState(initialEventId || events[0]?.id || '')
  const [code, setCode] = useState('')
  const [result, setResult] = useState<Result>({ kind: 'idle' })
  const [busy, setBusy] = useState(false)
  const [scan, setScan] = useState<'off' | 'starting' | 'on'>('off')
  const [scanNote, setScanNote] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const scannerRef = useRef<Scanner | null>(null)

  const canScan = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

  useEffect(() => {
    inputRef.current?.focus()
  }, [eventId, result.kind])

  useEffect(() => () => scannerRef.current?.stop(), [])

  const event = events.find((e) => e.id === eventId)
  const rows = useMemo(() => guests.filter((g) => g.event_id === eventId), [guests, eventId])
  const arrived = rows.filter((g) => g.status === 'attended').length
  const accepted = rows.filter((g) => g.status === 'confirmed' || g.status === 'attended').length

  const verify = async (raw: string) => {
    const needle = normalize(raw)
    if (!needle || busy) return
    setBusy(true)
    try {
      const guest = rows.find(
        (g) => normalize(g.qr_code) === needle || normalize(g.invite_token || '') === needle
      )
      if (!guest) {
        setResult({ kind: 'rejected', code: needle })
      } else if (guest.status === 'attended') {
        setResult({ kind: 'already', guest, at: guest.checked_in_at || null })
      } else {
        const out = await onCheckIn(guest.id)
        setResult(out.already ? { kind: 'already', guest, at: out.at } : { kind: 'accepted', guest })
      }
      setCode('')
    } catch {
      setResult({ kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const stopScan = () => {
    scannerRef.current?.stop()
    scannerRef.current = null
    setScan('off')
  }

  const startScan = async () => {
    if (scan !== 'off') return
    setScanNote('')
    setScan('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        setScan('off')
        return
      }
      videoRef.current.srcObject = stream
      await videoRef.current.play().catch(() => undefined)
      setScan('on')

      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      let live = true
      const tick = () => {
        const video = videoRef.current
        if (!live || !video || !ctx) return
        if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
          const found = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })
          if (found?.data) {
            live = false
            stopScan()
            void verify(found.data)
            return
          }
        }
        if (live) window.setTimeout(tick, 320)
      }
      window.setTimeout(tick, 600)

      scannerRef.current = {
        stop: () => {
          live = false
          stream.getTracks().forEach((t) => t.stop())
          if (videoRef.current) videoRef.current.srcObject = null
        },
      }
    } catch {
      setScan('off')
      setScanNote('الكاميرا مش متاحة أو مرفوضة. اكتب الرقم في الخانة.')
    }
  }

  return (
    <div className="door">
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">بوابة الاستقبال</div>
          <h1 className="ldg-h1">{event ? event.title : 'بوابة الاستقبال'}</h1>
        </div>
        <select className="ldg-inline-select" value={eventId} onChange={(e) => setEventId(e.target.value)} aria-label="المناسبة">
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>{ev.title}</option>
          ))}
        </select>
      </header>

      <div className="door-count">
        <b>{ar(arrived)}</b>
        <span>من {ar(accepted)} أكدوا · {ar(rows.length)} مدعو</span>
      </div>

      <form
        className="door-form"
        onSubmit={(e) => {
          e.preventDefault()
          void verify(code)
        }}
      >
        <input
          ref={inputRef}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="رقم الدخول"
          aria-label="رقم الدخول"
          dir="ltr"
        />
        <button type="submit" className="ldg-primary-solid" disabled={busy || !code.trim()}>
          {busy ? 'بنتحقق…' : 'تحقق'}
        </button>
      </form>

      {canScan && scan === 'off' && (
        <button type="button" className="door-scan" onClick={() => void startScan()}>
          امسح كود البطاقة بالكاميرا
        </button>
      )}

      {scan !== 'off' && (
        <div className="door-scanner">
          <video ref={videoRef} playsInline muted aria-label="كاميرا المسح" />
          <div className="door-scanner-foot">
            <span>{scan === 'starting' ? 'بنفتح الكاميرا…' : 'وجّه الكاميرا ناحية الكود'}</span>
            <button type="button" onClick={stopScan}>إلغاء</button>
          </div>
        </div>
      )}

      {scanNote && <p className="ldg-note door-scan-note">{scanNote}</p>}

      <div className={`door-result ${result.kind}`} role="status" aria-live="polite">
        {result.kind === 'idle' && (
          <p>اكتب رقم الدخول اللي على البطاقة، أو امسح الكود.</p>
        )}
        {result.kind === 'accepted' && (
          <>
            <div className="door-mark ok">✓</div>
            <div>
              <h2>{result.guest.name}</h2>
              <p>
                {result.guest.companions_count > 0
                  ? `معاه ${ar(result.guest.companions_count)} مرافق`
                  : 'بدون مرافقين'}
                {' · '}
                دخل {timeOf(new Date().toISOString())}
              </p>
            </div>
          </>
        )}
        {result.kind === 'already' && (
          <>
            <div className="door-mark warn">•</div>
            <div>
              <h2>{result.guest.name}</h2>
              <p>دخل قبل كده{result.at ? ` الساعة ${timeOf(result.at)}` : ''} — مش هيتحسب تاني.</p>
            </div>
          </>
        )}
        {result.kind === 'rejected' && (
          <>
            <div className="door-mark no">×</div>
            <div>
              <h2>الرقم مش في القائمة</h2>
              <p>{result.code} — مفيش مدعو بالرقم ده في المناسبة دي.</p>
            </div>
          </>
        )}
        {result.kind === 'error' && (
          <>
            <div className="door-mark no">×</div>
            <div>
              <h2>مش قادرين نسجل الدخول</h2>
              <p>الكتابة على السيرفر فشلت. جرّب تاني.</p>
            </div>
          </>
        )}
      </div>

      {events.length === 0 && (
        <p className="ldg-empty">
          مفيش مناسبات لسه.
          <button type="button" onClick={onNavigateEvents}>اعمل مناسبة الأول</button>
        </p>
      )}
    </div>
  )
}
