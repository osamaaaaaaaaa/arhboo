import type { EventRecord, GuestRecord, GuestStatus, GuestTier } from '../types'

export function mapEventGuestRow(row: Record<string, unknown>): GuestRecord {
  const isCheckedIn = Boolean(row.is_checked_in)
  const rawStatus = (row.rsvp_status as GuestStatus) || 'pending'
  const status: GuestStatus = isCheckedIn ? 'attended' : rawStatus

  return {
    id: String(row.id),
    event_id: String(row.event_id),
    name: String(row.full_name || row.name || ''),
    phone: String(row.phone || ''),
    companions_count: Number(row.companions_allowed ?? row.companions_count ?? 0),
    qr_code: String(row.qr_code || ''),
    invite_token: (row.invite_token as string | null) ?? null,
    status,
    tier: (row.tier as GuestTier) || 'friends',
    hospitality_note: (row.hospitality_note as string | null) ?? null,
    checked_in_at: (row.checked_in_at as string | null) ?? null,
    created_at: (row.created_at as string | undefined),
  }
}

export function buildInviteUrl(origin: string, token: string): string {
  return `${origin}/i/${encodeURIComponent(token)}`
}

export function formatArabicDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate))
  } catch {
    return isoDate
  }
}

export function downloadCalendarFile(event: EventRecord): void {
  const start = new Date(event.event_date)
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000)
  const toIcsDate = (d: Date) =>
    d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Arhboo//Invitation Platform//AR',
    'BEGIN:VEVENT',
    `UID:${event.id}@arhboo`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${event.title}`,
    `DESCRIPTION:${event.description || ''}`,
    `LOCATION:${event.location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${event.title.replace(/\s+/g, '-')}.ics`
  link.click()
  URL.revokeObjectURL(url)
}

export function buildWhatsAppInviteLink(params: {
  phone: string
  guestName: string
  eventTitle: string
  inviteUrl: string
  /** the invitation's own wording (template or custom), already filled in */
  message?: string
}): string {
  let digits = params.phone.replace(/[^0-9]/g, '')
  if (digits.startsWith('00')) {
    digits = digits.slice(2)
  } else if (digits.startsWith('05') && digits.length === 10) {
    digits = `966${digits.slice(1)}`
  } else if (digits.startsWith('01') && digits.length === 11) {
    digits = `20${digits.slice(1)}`
  }

  const message = params.message ||
    `أهلاً بك يا ${params.guestName}\n` +
    `يسعدنا ويشرفنا دعوتك لحضور: *${params.eventTitle}*\n\n` +
    `يمكنك فتح دعوتك الخاصة وتأكيد حضورك أو الاعتذار والحصول على بطاقة الدخول عبر الرابط التالي:\n` +
    `${params.inviteUrl}`

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}
