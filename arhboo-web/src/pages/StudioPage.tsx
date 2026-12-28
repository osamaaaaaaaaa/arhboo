import React, { useEffect, useState } from 'react'
import { Check, Eye, Loader2, Palette, QrCode, Save } from 'lucide-react'
import type { AppRoute, EventRecord, InvitationDesignConfig } from '../types'
import { SearchableSelect, type SelectOption } from '../components/ui/SearchableSelect'
import { ImageUploader } from '../components/ui/ImageUploader'
import { TemplateLibrary } from './ledger/TemplateLibrary'
import { BUILTIN_TEMPLATES, resolveTemplate, type CustomTemplate, type InvitationTemplate } from '../templates'
import { buildInviteUrl } from '../lib/formatters'

interface StudioPageProps {
  userId: string
  events: EventRecord[]
  onSaveDesign: (eventId: string, config: InvitationDesignConfig) => Promise<void>
  onNavigate: (route: AppRoute) => void
}

const NBSP = '\u00A0'

function bindDate(text: string): string {
  return text.replace(/\s+/g, NBSP)
}

function eventDateLabel(iso?: string): string {
  if (!iso) return bindDate('الأربعاء ٢٧ يناير')
  try {
    return bindDate(
      new Intl.DateTimeFormat('ar-EG-u-nu-arab', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(iso))
    )
  } catch {
    return bindDate(iso)
  }
}

function shortInviteUrl(url: string | null): string {
  if (!url) return 'arhboo.web.app/i/…'
  const m = /^https?:\/\/([^/]+)\/(i|invite)\/(.+)$/.exec(url)
  if (!m) return url.replace(/^https?:\/\//, '')
  const token = decodeURIComponent(m[3])
  return `${m[1]}/${m[2]}/${token.slice(0, 8)}…`
}

const THEME_OPTIONS: SelectOption[] = [
  { value: 'obsidian', label: 'ملكي أوبسيديان وزري (هوية أرحبوا)' },
  { value: 'emerald_ivory', label: 'فاخر عربي أصيل (زمردي وعاجي وذهبي)' },
  { value: 'blush_gold', label: 'عاجي ملكي ناعم (Ivory & Bronze)' },
  { value: 'gold', label: 'كلاسيكي ذهبي داكن (Royal Gold)' },
]

export const StudioPage: React.FC<StudioPageProps> = ({
  userId,
  events,
  onSaveDesign,
  onNavigate,
}) => {
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id || '')
  const currentEvent = events.find((e) => e.id === selectedEventId) || events[0]

  const [config, setConfig] = useState<InvitationDesignConfig>({
    theme: currentEvent?.design_config?.theme || 'obsidian',
    welcomeTitle:
      currentEvent?.design_config?.welcomeTitle || 'بكل الود والتقدير نتشرف بدعوتكم',
    hostSignature: currentEvent?.design_config?.hostSignature || 'الداعي',
    coverImage:
      currentEvent?.design_config?.coverImage || currentEvent?.cover_image || undefined,
    showCountdown: currentEvent?.design_config?.showCountdown ?? true,
    enableRsvp: currentEvent?.design_config?.enableRsvp ?? true,
    enableMemoryWall: currentEvent?.design_config?.enableMemoryWall ?? true,
    enableSmartPass: currentEvent?.design_config?.enableSmartPass ?? true,
  })

  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    if (currentEvent) {
      setConfig({
        theme: currentEvent.design_config?.theme || 'obsidian',
        welcomeTitle:
          currentEvent.design_config?.welcomeTitle ||
          'بكل الود والتقدير نتشرف بدعوتكم',
        hostSignature: currentEvent.design_config?.hostSignature || 'الداعي',
        coverImage:
          currentEvent.design_config?.coverImage ||
          currentEvent.cover_image ||
          undefined,
        showCountdown: currentEvent.design_config?.showCountdown ?? true,
        enableRsvp: currentEvent.design_config?.enableRsvp ?? true,
        enableMemoryWall: currentEvent.design_config?.enableMemoryWall ?? true,
        enableSmartPass: currentEvent.design_config?.enableSmartPass ?? true,
        templateId: currentEvent.design_config?.templateId || BUILTIN_TEMPLATES[0].id,
        inviteMessage:
          currentEvent.design_config?.inviteMessage ||
          resolveTemplate(currentEvent.design_config).copy.inviteMessage,
        customTemplate: currentEvent.design_config?.customTemplate,
      })
    }
  }, [currentEvent?.id])

  const eventOptions: SelectOption[] = events.map((e) => ({
    value: e.id,
    label: e.title,
    hint: e.location,
  }))

  const persist = async (next: InvitationDesignConfig) => {
    if (!currentEvent) return
    setConfig(next)
    setSaving(true)
    try {
      await onSaveDesign(currentEvent.id, next)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2200)
    } finally {
      setSaving(false)
    }
  }

  const handlePickTemplate = (tpl: InvitationTemplate) => {
    void persist({
      ...config,
      templateId: tpl.id,
      customTemplate: tpl.kind === 'custom' ? (tpl as CustomTemplate) : config.customTemplate,
      inviteMessage: config.inviteMessage || tpl.copy.inviteMessage,
    })
  }

  const handleSaveCustom = (tpl: CustomTemplate) => {
    try {
      const key = 'arhboo:custom-templates'
      const saved = JSON.parse(localStorage.getItem(key) || '[]') as CustomTemplate[]
      localStorage.setItem(key, JSON.stringify([tpl, ...saved.filter((t) => t.name !== tpl.name)].slice(0, 12)))
    } catch {
      /* the design still saves on the invitation */
    }
    void persist({ ...config, templateId: 'custom', customTemplate: tpl, inviteMessage: config.inviteMessage || tpl.copy.inviteMessage })
  }

  const handleSave = async () => {
    if (!currentEvent) return
    setSaving(true)
    setSavedNotice(false)
    try {
      await onSaveDesign(currentEvent.id, config)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2200)
    } finally {
      setSaving(false)
    }
  }

  if (events.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-[#111114] p-10 text-center space-y-3">
        <Palette className="w-8 h-8 text-zinc-500 mx-auto" />
        <h2 className="studio-sec-h">
          استوديو تصميم الدعوات
        </h2>
        <p className="text-xs text-zinc-400">
          أنشئ مناسبة أولاً لتتمكن من تخصيص تصميم الدعوة التفاعلية الخاصة بها
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'event_new' })}
          className="h-8 px-3 rounded-md bg-zinc-100 text-zinc-950 text-xs font-semibold"
        >
          إنشاء مناسبة الآن
        </button>
      </div>
    )
  }

  const inviteUrl = currentEvent ? buildInviteUrl(window.location.origin, currentEvent.id) : null
  const exampleMessage = {
    guest: 'كريم الشاذلي',
    event: currentEvent?.title?.trim() || 'حفل زفاف مريم وفيصل',
    date: eventDateLabel(currentEvent?.event_date),
    link: shortInviteUrl(inviteUrl),
  }

  const previewStyles =
    config.theme === 'emerald_ivory'
      ? {
          shell: 'bg-[#F7F0E3] border-[#123D34]/25',
          title: 'text-[#123D34]',
          sub: 'text-[#5C5347]',
          badge: 'border-[#123D34]/30 text-[#123D34] bg-white',
          card: 'border-[#D4AF37]/30 bg-white text-[#123D34]',
          cta: 'bg-[#123D34] text-[#F2CA74]',
        }
      : config.theme === 'blush_gold'
      ? {
          shell: 'bg-[#FAF4EC] border-[#C6975E]/35',
          title: 'text-[#2C221E]',
          sub: 'text-[#7A6A5E]',
          badge: 'border-[#C6975E]/40 text-[#9C7A54] bg-white',
          card: 'border-[#E8DEC8] bg-white text-[#B8864D]',
          cta: 'bg-[#B8864D] text-white',
        }
      : {
          shell: 'bg-[#0B0B0A] border-[#D4A553]/35',
          title: 'text-[#FAF4EC]',
          sub: 'text-[#A89F91]',
          badge: 'border-[#D4A553]/40 text-[#F2CA74] bg-[#171613]',
          card: 'border-[#D4A553]/25 bg-[#151412] text-[#F2CA74]',
          cta: 'bg-[#F2CA74] text-[#14110B]',
        }

  return (
    <div className="studio">
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">الدعوات</div>
          <h1 className="ldg-h1">الاستوديو</h1>
        </div>

        <div className="studio-actions">
          {currentEvent && (
            <>
              <button
                type="button"
                onClick={() =>
                  onNavigate({ name: 'invite', code: currentEvent.id })
                }
                className="ldg-quiet"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>افتح الدعوة</span>
              </button>
            </>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="ldg-primary"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedNotice ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{savedNotice ? 'اتحفظ' : 'حفظ'}</span>
          </button>
        </div>
      </header>

      <TemplateLibrary
        userId={userId}
        currentTemplateId={config.templateId || BUILTIN_TEMPLATES[0].id}
        currentMessage={config.inviteMessage || ''}
        inviteLink={inviteUrl}
        example={exampleMessage}
        custom={(config.customTemplate as CustomTemplate | undefined) || null}
        onPick={handlePickTemplate}
        onSaveCustom={handleSaveCustom}
        onMessage={(text) => setConfig((prev) => ({ ...prev, inviteMessage: text }))}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="studio-sec">
            <h2 className="studio-sec-h">
              1. اختيار المناسبة والنمط البصري
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="studio-label">
                  المناسبة المستهدفة
                </label>
                <SearchableSelect
                  options={eventOptions}
                  value={currentEvent?.id || ''}
                  onChange={setSelectedEventId}
                />
              </div>

              <div className="space-y-1.5">
                <label className="studio-label">
                  الطابع التصميمي
                </label>
                <SearchableSelect
                  options={THEME_OPTIONS}
                  value={config.theme}
                  onChange={(v) =>
                    setConfig((prev) => ({
                      ...prev,
                      theme: v as InvitationDesignConfig['theme'],
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="studio-sec">
            <h2 className="studio-sec-h">
              2. النصوص والغلاف
            </h2>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="studio-label">
                  عبارة الترحيب الرئيسية
                </label>
                <input
                  type="text"
                  value={config.welcomeTitle}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, welcomeTitle: e.target.value }))
                  }
                  className="studio-input"
                />
              </div>

              <div className="space-y-1.5">
                <label className="studio-label">
                  توقيع الداعي
                </label>
                <input
                  type="text"
                  value={config.hostSignature}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, hostSignature: e.target.value }))
                  }
                  className="studio-input"
                />
              </div>

              <div className="space-y-1.5">
                <label className="studio-label">
                  صورة الغلاف
                </label>
                <ImageUploader
                  userId={userId}
                  value={config.coverImage}
                  onChange={(url) =>
                    setConfig((prev) => ({ ...prev, coverImage: url || undefined }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="studio-sec">
            <h2 className="studio-sec-h">
              3. الوحدات التفاعلية
            </h2>
            <div className="studio-mods">
              {[
                { key: 'showCountdown', label: 'العداد التنازلي للموعد' },
                { key: 'enableRsvp', label: 'تأكيد الحضور الذكي والمرافقين' },
                { key: 'enableSmartPass', label: 'بطاقة الدخول الذكية (QR)' },
                { key: 'enableMemoryWall', label: 'حائط التهاني والذكريات' },
              ].map((mod) => {
                const checked = Boolean(
                  config[mod.key as keyof InvitationDesignConfig]
                )
                return (
                  <label
                    key={mod.key}
                    className="studio-mod"
                  >
                    <span className="text-xs text-zinc-200">{mod.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          [mod.key]: e.target.checked,
                        }))
                      }
                      className="appearance-none w-4 h-4 rounded border border-zinc-600 bg-zinc-900 checked:bg-zinc-100 checked:border-zinc-100 cursor-pointer relative"
                    />
                  </label>
                )
              })}
            </div>
          </div>
        </div>

        {/* Live Mobile Frame Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 studio-preview">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">
                معاينة شاشة المدعو
              </span>
              <span className="text-[11px] text-zinc-500">عرض حي</span>
            </div>

            <div className={`mx-auto max-w-[320px] rounded-lg border overflow-hidden transition-colors ${previewStyles.shell}`}>
              {config.coverImage ? (
                <img
                  src={config.coverImage}
                  alt="غلاف الدعوة"
                  className="w-full h-36 object-cover border-b border-zinc-800/40"
                />
              ) : (
                <div className="w-full h-24 border-b border-zinc-800/20 flex items-center justify-center">
                  <img
                    src="/logo.png"
                    alt="أرحبوا"
                    className="w-10 h-10 rounded-md object-contain"
                  />
                </div>
              )}

              <div className="p-4 space-y-3 text-center">
                <span
                  className={`inline-block px-2.5 py-0.5 rounded border text-[11px] ${previewStyles.badge}`}
                >
                  {config.welcomeTitle}
                </span>

                <h3
                  className={`text-lg font-bold ${previewStyles.title}`}
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  {currentEvent?.title}
                </h3>

                <p className={`text-xs leading-relaxed ${previewStyles.sub}`}>
                  {currentEvent?.description || 'يسعدنا حضوركم ومشاركتنا هذه المناسبة.'}
                </p>

                {config.showCountdown && (
                  <div className="grid grid-cols-4 gap-1.5 pt-1">
                    {['12 يوم', '08 س', '45 د', '20 ث'].map((t) => (
                      <div
                        key={t}
                        className={`rounded border py-1.5 text-[11px] tabular-nums ${previewStyles.card}`}
                      >
                        {t}
                      </div>
                    ))}
                  </div>
                )}

                {config.enableRsvp && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className={`h-8 rounded text-xs font-semibold flex items-center justify-center ${previewStyles.cta}`}>
                      تأكيد الحضور
                    </div>
                    <div className={`h-8 rounded border text-xs flex items-center justify-center ${previewStyles.card}`}>
                      اعتذار بلباقة
                    </div>
                  </div>
                )}

                {config.enableSmartPass && (
                  <div className={`pt-2 border-t border-zinc-800/20 flex items-center justify-center gap-2 text-[11px] ${previewStyles.sub}`}>
                    <QrCode className="w-4 h-4" />
                    <span>بطاقة الدخول الذكية مفعلة</span>
                  </div>
                )}

                <div className={`pt-2 text-[11px] ${previewStyles.sub}`}>
                  {config.hostSignature}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
