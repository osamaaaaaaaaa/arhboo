import React, { useState } from 'react'
import { ArrowRight, Loader2, Save } from 'lucide-react'
import type { EventCategory, EventRecord, EventStatus } from '../types'
import { SearchableSelect, type SelectOption } from '../components/ui/SearchableSelect'
import { ImageUploader } from '../components/ui/ImageUploader'

interface EventFormPageProps {
  userId: string
  initialEvent?: EventRecord
  onBack: () => void
  onSave: (payload: Omit<EventRecord, 'id' | 'created_at'> & { id?: string }) => Promise<void>
}

const CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'wedding', label: 'حفل زفاف / خطوبة' },
  { value: 'graduation', label: 'حفل تخرج' },
  { value: 'conference', label: 'مؤتمر أو ندوة' },
  { value: 'corporate', label: 'فعالية شركات' },
  { value: 'private_dinner', label: 'عزومة أو مناسبة خاصة' },
]

const STATUS_OPTIONS: SelectOption[] = [
  { value: 'published', label: 'منشورة (جاهزة لاستقبال الردود)' },
  { value: 'draft', label: 'مسودة (قيد التجهيز)' },
  { value: 'completed', label: 'منتهية' },
]

export const EventFormPage: React.FC<EventFormPageProps> = ({
  userId,
  initialEvent,
  onBack,
  onSave,
}) => {
  const isEdit = Boolean(initialEvent)

  const defaultDate = initialEvent?.event_date
    ? new Date(initialEvent.event_date).toISOString().slice(0, 16)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)

  const [title, setTitle] = useState(initialEvent?.title || '')
  const [description, setDescription] = useState(initialEvent?.description || '')
  const [category, setCategory] = useState<EventCategory>(
    initialEvent?.category || 'wedding'
  )
  const [status, setStatus] = useState<EventStatus>(
    initialEvent?.status || 'published'
  )
  const [eventDate, setEventDate] = useState(defaultDate)
  const [location, setLocation] = useState(initialEvent?.location || '')
  const [mapUrl, setMapUrl] = useState(initialEvent?.map_url || '')
  const [coverImage, setCoverImage] = useState<string | null>(
    initialEvent?.cover_image || initialEvent?.design_config?.coverImage || null
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!title.trim() || !location.trim() || !eventDate) {
      setError('يرجى استكمال عنوان المناسبة والموعد والموقع')
      return
    }

    setSaving(true)
    try {
      await onSave({
        id: initialEvent?.id,
        user_id: initialEvent?.user_id || userId,
        title: title.trim(),
        description: description.trim() || null,
        event_date: new Date(eventDate).toISOString(),
        location: location.trim(),
        map_url: mapUrl.trim() || null,
        status,
        category,
        cover_image: coverImage,
        design_config: {
          theme: initialEvent?.design_config?.theme || 'obsidian',
          welcomeTitle:
            initialEvent?.design_config?.welcomeTitle ||
            'بكل الود والتقدير نتشرف بدعوتكم',
          hostSignature:
            initialEvent?.design_config?.hostSignature || 'الداعي',
          coverImage: coverImage || undefined,
          showCountdown: initialEvent?.design_config?.showCountdown ?? true,
          enableRsvp: initialEvent?.design_config?.enableRsvp ?? true,
          enableMemoryWall: initialEvent?.design_config?.enableMemoryWall ?? true,
          enableSmartPass: initialEvent?.design_config?.enableSmartPass ?? true,
        },
      })
    } catch {
      setError('تعذر حفظ المناسبة، يرجى المحاولة مرة أخرى')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      {/* Header with Back Button */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-8 px-2.5 rounded-md border border-zinc-800 bg-[#111114] text-xs text-zinc-300 hover:text-zinc-100 hover:bg-zinc-900 flex items-center gap-1.5 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>رجوع</span>
          </button>
          <div>
            <h1 className="text-lg font-semibold text-zinc-100">
              {isEdit ? 'تعديل بيانات المناسبة' : 'إنشاء مناسبة جديدة'}
            </h1>
            <p className="text-xs text-zinc-400">
              أدخل تفاصيل المناسبة لتجهيز صفحة الدعوة التفاعلية
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1 */}
        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            1. البيانات الأساسية
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                عنوان المناسبة
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: حفل زفاف فيصل ونورة"
                className="w-full h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                تصنيف المناسبة
              </label>
              <SearchableSelect
                options={CATEGORY_OPTIONS}
                value={category}
                onChange={(val) => setCategory(val as EventCategory)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                حالة النشر
              </label>
              <SearchableSelect
                options={STATUS_OPTIONS}
                value={status}
                onChange={(val) => setStatus(val as EventStatus)}
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                نص الدعوة الترحيبي
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اكتب رسالة ترحيبية مختصرة تظهر للمدعوين..."
                className="w-full p-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 resize-none"
              />
            </div>
          </div>
        </section>

        {/* Section 2 */}
        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            2. الموعد والموقع
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                تاريخ ووقت المناسبة
              </label>
              <input
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                اسم القاعة أو الموقع
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: فندق الريتز كارلتون — القاعة الكبرى"
                className="w-full h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-300 block">
                رابط الموقع الجغرافي على الخريطة (اختياري)
              </label>
              <input
                type="url"
                dir="ltr"
                value={mapUrl}
                onChange={(e) => setMapUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full h-9 px-3 rounded-md bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 text-left"
              />
            </div>
          </div>
        </section>

        {/* Section 3 */}
        <section className="rounded-lg border border-zinc-800 bg-[#111114] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            3. الهوية البصرية وغلاف الدعوة
          </h2>
          <ImageUploader
            userId={userId}
            value={coverImage}
            onChange={setCoverImage}
            label="رفع صورة غلاف الدعوة"
          />
        </section>

        {error && (
          <div className="rounded-md border border-red-900/50 bg-red-950/30 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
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
              <Save className="w-4 h-4" />
            )}
            <span>{isEdit ? 'حفظ التعديلات' : 'حفظ ونشر المناسبة'}</span>
          </button>
        </div>
      </form>
    </div>
  )
}
