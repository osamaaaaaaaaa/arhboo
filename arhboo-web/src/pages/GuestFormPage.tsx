import React, { useState } from 'react'
import { ArrowRight, Loader2, UserPlus } from 'lucide-react'
import type { EventRecord, GuestRecord, GuestTier } from '../types'
import { SearchableSelect, type SelectOption } from '../components/ui/SearchableSelect'

interface GuestFormPageProps {
  events: EventRecord[]
  onBack: () => void
  onSave: (payload: Omit<GuestRecord, 'id' | 'created_at'>) => Promise<void>
}

function createInviteToken(): string {
  const bytes = new Uint8Array(24)
  window.crypto.getRandomValues(bytes)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

const DIAL_CODES = [
  { value: '20', label: 'مصر +20' },
  { value: '966', label: 'السعودية +966' },
  { value: '971', label: 'الإمارات +971' },
  { value: '965', label: 'الكويت +965' },
  { value: '974', label: 'قطر +974' },
  { value: '973', label: 'البحرين +973' },
  { value: '968', label: 'عمان +968' },
  { value: '962', label: 'الأردن +962' },
]

const TIER_OPTIONS: SelectOption[] = [
  { value: 'vip', label: 'شخصيات هامة (VIP)' },
  { value: 'family', label: 'الأهل والعائلة' },
  { value: 'friends', label: 'الأصدقاء' },
  { value: 'work', label: 'زملاء العمل والشركاء' },
]

export const GuestFormPage: React.FC<GuestFormPageProps> = ({
  events,
  onBack,
  onSave,
}) => {
  const eventOptions: SelectOption[] = events.map((ev) => ({
    value: ev.id,
    label: ev.title,
    hint: ev.location,
  }))

  const [eventId, setEventId] = useState(events[0]?.id || '')
  const [tier, setTier] = useState<GuestTier>('friends')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [dial, setDial] = useState('20')
  const [companions, setCompanions] = useState('0')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!eventId) {
      setError('يرجى اختيار المناسبة أولاً')
      return
    }
    if (!name.trim() || !phone.trim()) {
      setError('يرجى إدخال اسم المدعو ورقم الجوال')
      return
    }

    setSaving(true)
    try {
      const digits = phone.replace(/[^0-9]/g, '').replace(/^0+/, '')
      const fullPhone = phone.trim().startsWith('+')
        ? phone.trim()
        : `+${dial}${digits}`
      const code = `ARH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
      await onSave({
        event_id: eventId,
        name: name.trim(),
        phone: fullPhone,
        companions_count: Math.max(0, Number(companions) || 0),
        qr_code: code,
        invite_token: createInviteToken(),
        status: 'pending',
        tier,
      })
    } catch {
      setError('تعذر إضافة المدعو، يرجى المحاولة مرة أخرى')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-zinc-800">
        <button
          type="button"
          onClick={onBack}
          className="h-8 px-2.5 rounded-md border border-zinc-800 bg-[#111114] text-xs text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900 flex items-center gap-1.5 transition-colors"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>رجوع</span>
        </button>
        <div>
          <h1 className="text-lg font-semibold text-zinc-100">إضافة مدعو جديد</h1>
          <p className="text-xs text-zinc-400">
            توليد بطاقة دخول ذكية ورابط دعوة شخصي للمدعو
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            1. المناسبة وفئة الضيف
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                المناسبة
              </label>
              <SearchableSelect
                options={eventOptions}
                value={eventId}
                onChange={setEventId}
                placeholder="اختر المناسبة..."
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                تصنيف الضيف
              </label>
              <SearchableSelect
                options={TIER_OPTIONS}
                value={tier}
                onChange={(v) => setTier(v as GuestTier)}
              />
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            2. بيانات المدعو والمرافقين
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                الاسم الكامل للمدعو
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: الأستاذ عبد الرحمن المنصور"
                className="w-full h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                رقم الجوال
              </label>
              <div className="flex gap-2">
                <select
                  value={dial}
                  onChange={(e) => setDial(e.target.value)}
                  aria-label="كود الدولة"
                  className="h-9 px-2 rounded-md bg-[#09090B] border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-zinc-500 cursor-pointer"
                >
                  {DIAL_CODES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="1000000000"
                  className="flex-1 min-w-0 h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 text-left"
                />
              </div>
              <p className="text-[10.5px] text-zinc-500">
                اكتب الرقم من غير كود الدولة، أو اكتبه كامل بالكود.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                عدد المرافقين المسموح
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={companions}
                  onChange={(e) => setCompanions(e.target.value)}
                  className="w-full h-9 px-3 pl-14 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 tabular-nums focus:outline-none focus:border-zinc-500"
                />
                <span className="absolute left-3 top-2.5 text-xs text-zinc-500">
                  مرافق
                </span>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-md border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-4 rounded-md border border-zinc-800 bg-[#111114] text-xs font-medium text-zinc-300 hover:bg-zinc-900 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            <span>حفظ وإصدار بطاقة الدخول</span>
          </button>
        </div>
      </form>
    </div>
  )
}
