import React, { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowLeft,
  BarChart3,
  Check,
  CheckCircle2,
  Heart,
  LayoutTemplate,
  Link2,
  MapPin,
  MessageCircle,
  QrCode,
  ScanLine,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { SubscriptionPlan } from '../types'
import { BUILTIN_TEMPLATES } from '../templates'

interface LandingPageProps {
  plans: SubscriptionPlan[]
  onOpenLogin: () => void
}

const CURRENT_YEAR = new Date().getFullYear()

const EASE_LUXURY: [number, number, number, number] = [0.22, 1, 0.36, 1]

type HeroThemeKey = 'obsidian' | 'emerald_ivory' | 'blush_gold'
type StoryStepKey = 'whatsapp' | 'envelope' | 'rsvp' | 'gate'

const HERO_THEMES: Record<
  HeroThemeKey,
  {
    label: string
    cardBg: string
    border: string
    titleColor: string
    subColor: string
    accentBg: string
    accentText: string
    pillBg: string
  }
> = {
  obsidian: {
    label: 'أوبسيديان وزري',
    cardBg: 'bg-[#0C0C0B]/95',
    border: 'border-[#D4A553]/45',
    titleColor: 'text-[#FAF4EC]',
    subColor: 'text-[#C4BAA9]',
    accentBg: 'bg-[#171613]',
    accentText: 'text-[#F2CA74]',
    pillBg: 'bg-[#151412] border-[#D4A553]/25',
  },
  emerald_ivory: {
    label: 'زمردي وعاجي',
    cardBg: 'bg-[#F7F0E3]',
    border: 'border-[#123D34]/30',
    titleColor: 'text-[#123D34]',
    subColor: 'text-[#4E463C]',
    accentBg: 'bg-[#123D34]',
    accentText: 'text-[#8A6D1F]',
    pillBg: 'bg-white border-[#D4AF37]/35',
  },
  blush_gold: {
    label: 'عاجي ملكي',
    cardBg: 'bg-[#FAF4EC]',
    border: 'border-[#C6975E]/40',
    titleColor: 'text-[#2C221E]',
    subColor: 'text-[#5F5044]',
    accentBg: 'bg-[#FFFDFB]',
    accentText: 'text-[#8A5A2B]',
    pillBg: 'bg-white border-[#E8DEC8]',
  },
}

const STORY_STEPS: {
  id: StoryStepKey
  number: string
  tag: string
  title: string
  description: string
}[] = [
  {
    id: 'whatsapp',
    number: '01',
    tag: 'الرسالة الشخصية',
    title: 'دعوة باسمه.. لا رسالة جماعية',
    description:
      'يستلم كل ضيف رسالة واتساب مخصصة باسمه تحمل رابطه الخاص، لتعرف بدقة من أكد حضوره ومن اعتذر.',
  },
  {
    id: 'envelope',
    number: '02',
    tag: 'لحظة الانبهار',
    title: 'افتتاح يليق بمناسبتك',
    description:
      'يفتح الرابط فتنكشف له الدعوة بتصميمها الفاخر والعداد التنازلي وموقع القاعة، دون تحميل أي تطبيق.',
  },
  {
    id: 'rsvp',
    number: '03',
    tag: 'تأكيد التشريف',
    title: 'تأكيد الحضور وإصدار البطاقة فوراً',
    description:
      'يحدد حضوره وعدد المرافقين وتفضيلات الضيافة بخطوات بسيطة، فتصدر له بطاقة دخوله في اللحظة نفسها.',
  },
  {
    id: 'gate',
    number: '04',
    tag: 'بوابة القاعة',
    title: 'استقبال منظم بلا ازدحام',
    description:
      'يمسح مشرف البوابة بطاقة الضيف فيُعتمد دخوله مباشرة، وتتحدث أعداد الحضور في لوحتك لحظياً.',
  },
]

const MARQUEE_ITEMS = [
  'حفلات الزفاف',
  'القمم والمؤتمرات',
  'حفلات التخرج',
  'المجالس الخاصة',
  'أمسيات التكريم',
  'الفعاليات الرسمية',
]

const FEATURES = [
  {
    icon: Link2,
    title: 'رابط خاص لكل مدعو',
    desc: 'دعوة شخصية باسم كل ضيف، تتابع منها التأكيدات والاعتذارات وعدد المرافقين بدقة.',
  },
  {
    icon: LayoutTemplate,
    title: 'تصاميم عربية أصيلة',
    desc: 'اتجاهات فنية متعددة من الزري والمرمر إلى القاعة، تُخصّص بالأسماء والنصوص والألوان.',
  },
  {
    icon: UserCheck,
    title: 'تأكيد حضور وضيافة',
    desc: 'يختار الضيف حضوره ومرافقيه وتفضيلات ضيافته، وتصلك الصورة كاملة قبل المناسبة.',
  },
  {
    icon: ScanLine,
    title: 'بوابة دخول ذكية',
    desc: 'بطاقة دخول لكل ضيف تُمسح عند الباب، فيُستقبل ضيوفك بسلاسة وتُسجّل الحضور لحظياً.',
  },
  {
    icon: BarChart3,
    title: 'لوحة متابعة واضحة',
    desc: 'مناسباتك وضيوفك وحالاتهم في مكان واحد، من أول دعوة حتى إغلاق البوابة.',
  },
  {
    icon: Heart,
    title: 'سجل تهانٍ دائم',
    desc: 'كلمات الأحبة وتهانيهم محفوظة مع مناسبتك، ذكرى تبقى بعد انتهاء الليلة.',
  },
]

/** Polished showcase copy per built-in template (definitions live in src/templates). */
const TEMPLATE_SHOWCASE_COPY: Record<string, string> = {
  zari: 'قماش داكن وخيط ذهبي يُنسج حول الاسم. الهوية الأصلية لأرحبوا.',
  arch: 'ورق عاجي وقوس محفور وحبر أخضر غامق. هدوء ومهابة.',
  ink: 'صفحة بيضاء وكتلة نص واحدة بعنوان ضخم. تحريري صريح وأنيق.',
  night: 'كحلي عميق وفضة واسم مضيء. للسهرات وحفلات الخطوبة.',
  marble: 'رخام فاتح ولمسة تراكوتا وخط ذهبي رقيق. كلاسيكي بروح حديثة.',
  marquee: 'ملصق كبير وحروف عريضة وشريط لون واحد. حضور صاخب ومبهج.',
  floral: 'خلفية ورد داكنة كاملة واسم بلون الشامبانيا. رومانسي وفاخر.',
  stone: 'رخام طبيعي فاتح بعروق رمادية وحبر داكن. هادئ وراقٍ.',
  foil: 'ورق ذهبي كامل واسم داكن محفور عليه. للمناسبات الكبيرة.',
  brush: 'صورة قاعة كاملة العرض والنص في أسفلها. لأفخم الحفلات.',
}

const FAQS = [
  {
    q: 'هل يحتاج الضيف إلى تحميل تطبيق؟',
    a: 'لا. يفتح الضيف رابطه الخاص من متصفح هاتفه مباشرة، فيشاهد الدعوة ويؤكد حضوره ويستلم بطاقة دخوله دون أي تحميل أو تسجيل.',
  },
  {
    q: 'كيف تصل الدعوة إلى الضيوف؟',
    a: 'لكل ضيف رابط شخصي باسمه، ترسله عبر واتساب من لوحة التحكم، فتصل الدعوة بصياغة مخصصة تحمل اسم الضيف وتفاصيل مناسبتك.',
  },
  {
    q: 'هل أستطيع تخصيص تصميم الدعوة؟',
    a: 'نعم. تختار من اتجاهات فنية متعددة، ثم تخصص الأسماء والنصوص والأقسام الظاهرة كالعداد التنازلي وتأكيد الحضور وحائط التهاني، أو تبني تصميمك الخاص.',
  },
  {
    q: 'كيف يعمل تأكيد الحضور وبطاقة الدخول؟',
    a: 'يؤكد الضيف حضوره وعدد مرافقيه وتفضيلات ضيافته من صفحته الخاصة، فتصدر له بطاقة دخول برمز يُمسح عند بوابة القاعة لتسجيل وصوله مباشرة في لوحتك.',
  },
  {
    q: 'هل تناسب أرحبوا مناسبات غير الزفاف؟',
    a: 'نعم، المنصة مصممة للزفاف والخطوبة والتخرج والمؤتمرات والمجالس الخاصة وأمسيات التكريم، مع نصوص وتصاميم تلائم كل مناسبة.',
  },
  {
    q: 'ماذا عن خصوصية بيانات الضيوف؟',
    a: 'كل ضيف يرى دعوته الخاصة فقط عبر رابطه الشخصي، وبيانات ضيوفك وتأكيداتهم تظهر في حسابك أنت وحدك ضمن لوحة التحكم.',
  },
]

const intervalLabel = (plan: SubscriptionPlan) =>
  plan.interval === 'yearly'
    ? 'سنوياً'
    : plan.interval === 'one_time'
      ? 'مرة واحدة'
      : 'شهرياً'

const planFeatures = (plan: SubscriptionPlan): string[] => {
  const fromMetadata = plan.metadata?.features?.filter(Boolean) ?? []
  if (fromMetadata.length > 0) return fromMetadata
  const derived: string[] = []
  if (plan.max_events != null)
    derived.push(`حتى ${plan.max_events} مناسبة`)
  if (plan.max_guests_per_event != null)
    derived.push(`حتى ${plan.max_guests_per_event} ضيف في المناسبة`)
  if (plan.can_use_custom_templates) derived.push('تصاميم مخصصة')
  if (plan.can_use_checkin) derived.push('تسجيل دخول عند البوابة')
  if (plan.can_export_qr) derived.push('تصدير بطاقات الدخول')
  if (plan.can_remove_branding) derived.push('إزالة هوية أرحبوا')
  return derived
}

/** Interactive 3D perspective card with mouse-tracking tilt + gold foil glare.
 *  Fully static when the visitor prefers reduced motion. */
const TiltCard: React.FC<{
  children: React.ReactNode
  className?: string
  disabled?: boolean
}> = ({ children, className = '', disabled = false }) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const mouseX = useMotionValue(0.5)
  const mouseY = useMotionValue(0.5)

  const rotateX = useSpring(useTransform(mouseY, [0, 1], [7, -7]), {
    stiffness: 260,
    damping: 26,
  })
  const rotateY = useSpring(useTransform(mouseX, [0, 1], [-7, 7]), {
    stiffness: 260,
    damping: 26,
  })

  const glareX = useTransform(mouseX, [0, 1], ['0%', '100%'])
  const glareY = useTransform(mouseY, [0, 1], ['0%', '100%'])
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, rgba(242, 202, 116, 0.16), transparent 70%)`

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    mouseX.set((e.clientX - rect.left) / rect.width)
    mouseY.set((e.clientY - rect.top) / rect.height)
  }

  const handleLeave = () => {
    mouseX.set(0.5)
    mouseY.set(0.5)
  }

  return (
    <div style={{ perspective: 1000 }} className={className}>
      <motion.div
        ref={cardRef}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={
          disabled
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        className="relative h-full w-full"
      >
        {children}
        {!disabled && (
          <motion.div
            style={{ background: glareBg }}
            className="pointer-events-none absolute inset-0 rounded-2xl"
          />
        )}
      </motion.div>
    </div>
  )
}

export const LandingPage: React.FC<LandingPageProps> = ({
  plans,
  onOpenLogin,
}) => {
  const [heroTheme, setHeroTheme] = useState<HeroThemeKey>('obsidian')
  const [activeStory, setActiveStory] = useState<StoryStepKey>('whatsapp')
  const [tickSec, setTickSec] = useState(42)
  const reduceMotion = useReducedMotion() ?? false

  const heroRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  })

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const bgScale = useTransform(heroScroll, [0, 1], [1.02, 1.12])
  const bgY = useTransform(heroScroll, [0, 1], [0, 70])

  useEffect(() => {
    if (reduceMotion) return
    const id = window.setInterval(() => {
      setTickSec((s) => (s === 0 ? 59 : s - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [reduceMotion])

  const themeStyle = HERO_THEMES[heroTheme]
  const fadeUp = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 0.7, delay, ease: EASE_LUXURY },
  })

  return (
    <div className="min-h-screen bg-[#080809] text-[#F5EFE6] selection:bg-[#F2CA74]/25 overflow-x-clip">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[60] focus:rounded-full focus:bg-[#F2CA74] focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-[#14110B]"
      >
        تخطَّ إلى المحتوى
      </a>

      {/* Top Scroll Progress Gold Thread */}
      {!reduceMotion && (
        <motion.div
          style={{ scaleX, transformOrigin: '100% 50%' }}
          className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-gradient-to-l from-[#C8963E] via-[#F2CA74] to-[#C8963E]"
        />
      )}

      {/* Sticky Editorial Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080809]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 min-h-16 py-2 flex items-center justify-between gap-4">
          <a href="#main" className="flex items-center gap-3 shrink-0">
            <span className="w-10 h-10 rounded-t-full rounded-b-md border border-[#D4A553]/50 bg-[#141311] p-1 flex items-center justify-center">
              <img
                src="/logo.png"
                alt=""
                width={40}
                height={40}
                className="w-full h-full object-contain"
              />
            </span>
            <span>
              <span
                className="block text-xl font-bold text-[#FAF4EC] leading-none"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                أرحبوا
              </span>
              <span className="block text-xs text-[#C4BAA9] mt-1">
                منصة الدعوات الذكية
              </span>
            </span>
          </a>

          <nav
            aria-label="أقسام الصفحة"
            className="hidden lg:flex items-center gap-8 text-sm font-medium text-[#D5CCC0]"
          >
            <a href="#templates" className="py-2 hover:text-[#F2CA74] transition-colors">
              التصاميم
            </a>
            <a href="#features" className="py-2 hover:text-[#F2CA74] transition-colors">
              المزايا
            </a>
            <a href="#story" className="py-2 hover:text-[#F2CA74] transition-colors">
              رحلة الضيف
            </a>
            <a href="#pricing" className="py-2 hover:text-[#F2CA74] transition-colors">
              الباقات
            </a>
            <a href="#faq" className="py-2 hover:text-[#F2CA74] transition-colors">
              الأسئلة الشائعة
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-11 px-6 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-sm font-bold hover:brightness-105 transition cursor-pointer shrink-0"
          >
            تسجيل الدخول
          </button>
        </div>
      </header>

      <main id="main">
        {/* ============================== HERO ============================== */}
        <section
          ref={heroRef}
          className="relative flex items-center border-b border-[#D4A553]/20 overflow-hidden"
        >
          <motion.div
            style={reduceMotion ? undefined : { scale: bgScale, y: bgY }}
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
          >
            <img
              src="/images/hero-ballroom.jpg"
              alt=""
              width={1344}
              height={756}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-center opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-[#080809] via-[#080809]/85 to-[#080809]/50" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080809] via-transparent to-[#080809]/60" />
          </motion.div>

          <div className="max-w-6xl mx-auto px-5 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10 w-full">
            <div className="lg:col-span-6 space-y-7 text-center lg:text-right">
              <p className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#D4A553]/40 bg-[#12110F]/85 backdrop-blur-md text-sm text-[#F2CA74]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>دعوات عربية فاخرة وإدارة بوابة ذكية</span>
              </p>

              <h1
                className="text-[42px] leading-[1.25] sm:text-6xl sm:leading-[1.2] lg:text-[64px] font-bold text-[#FAF4EC]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                دعواتٌ ملكيةٌ تليق
                <span className="block text-[#F2CA74] mt-1">بمقام ضيوفك</span>
              </h1>

              <p className="text-base sm:text-lg text-[#E3DACB] leading-relaxed max-w-xl mx-auto lg:mx-0">
                صمّم دعوة رقمية فاخرة بهويتك، أرسل رابطاً شخصياً لكل ضيف عبر
                واتساب، وتابع تأكيدات الحضور واستقبال القاعة ببطاقات دخول
                ذكية — من مكان واحد.
              </p>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="min-h-12 px-8 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-base font-bold inline-flex items-center gap-2 hover:brightness-105 transition cursor-pointer"
                >
                  <span>ابدأ مناسبتك الآن</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href="#templates"
                  className="min-h-12 px-8 rounded-full border border-[#D4A553]/50 bg-[#0C0C0B]/70 backdrop-blur-md text-[#FAF4EC] text-base font-semibold inline-flex items-center gap-2 hover:border-[#F2CA74] hover:text-[#F2CA74] transition"
                >
                  <LayoutTemplate className="w-4 h-4" aria-hidden="true" />
                  <span>شاهد التصاميم</span>
                </a>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 border-t border-white/10 max-w-xl mx-auto lg:mx-0 text-right">
                {[
                  { icon: Link2, label: 'رابط شخصي لكل ضيف' },
                  { icon: UserCheck, label: 'تأكيد حضور لحظي' },
                  { icon: QrCode, label: 'بطاقة دخول ذكية' },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center justify-center lg:justify-start gap-2 text-sm text-[#E3DACB]"
                  >
                    <item.icon
                      className="w-4 h-4 text-[#F2CA74] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Interactive invitation sample */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="hover-only-hint text-sm font-medium text-[#E3DACB]">
                  حرّك المؤشر على البطاقة واختر الطابع:
                </span>
                <span className="touch-only-hint text-sm font-medium text-[#E3DACB]">
                  اختر طابع الدعوة:
                </span>
                <div
                  role="group"
                  aria-label="طابع بطاقة الدعوة التجريبية"
                  className="flex items-center gap-1 p-1 rounded-full bg-[#0C0C0B]/85 backdrop-blur-md border border-[#D4A553]/30"
                >
                  {(Object.keys(HERO_THEMES) as HeroThemeKey[]).map((key) => {
                    const active = heroTheme === key
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setHeroTheme(key)}
                        className={`relative min-h-11 px-4 rounded-full text-sm transition-colors cursor-pointer ${
                          active
                            ? 'text-[#14110B] font-bold'
                            : 'text-[#E3DACB] hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={reduceMotion ? undefined : 'hero-theme-pill'}
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 32,
                            }}
                            className="absolute inset-0 rounded-full bg-[#F2CA74]"
                          />
                        )}
                        <span className="relative z-10">
                          {HERO_THEMES[key].label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                <TiltCard className="sm:col-span-7" disabled={reduceMotion}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={heroTheme}
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.32, ease: EASE_LUXURY }}
                      className={`h-full rounded-2xl border ${themeStyle.border} ${themeStyle.cardBg} backdrop-blur-md p-6 text-center flex flex-col justify-between space-y-5 shadow-2xl`}
                    >
                      <div className="space-y-3">
                        <div
                          className={`mx-auto w-14 h-14 rounded-t-full rounded-b-lg border ${themeStyle.border} ${themeStyle.accentBg} p-2 flex items-center justify-center`}
                        >
                          <img
                            src="/logo.png"
                            alt=""
                            width={56}
                            height={56}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div
                          className={`text-sm font-medium ${themeStyle.accentText}`}
                        >
                          بكل الود والتقدير نتشرف بدعوتكم
                        </div>
                        <div
                          className={`text-3xl sm:text-4xl font-bold break-words ${themeStyle.titleColor}`}
                          style={{ fontFamily: "'Amiri', serif" }}
                        >
                          فيصل ونورة
                        </div>
                        <div
                          className={`text-sm flex items-center justify-center gap-1.5 ${themeStyle.subColor}`}
                        >
                          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>قاعة المملكة للاحتفالات — الرياض</span>
                        </div>
                      </div>

                      <div
                        className="grid grid-cols-4 gap-1.5 pt-2"
                        aria-label="العد التنازلي التجريبي للمناسبة"
                      >
                        {[
                          { v: '18', l: 'يوم' },
                          { v: '06', l: 'ساعة' },
                          { v: '24', l: 'دقيقة' },
                          { v: String(tickSec).padStart(2, '0'), l: 'ثانية' },
                        ].map((u) => (
                          <div
                            key={u.l}
                            className={`rounded-lg border py-2 ${themeStyle.pillBg}`}
                          >
                            <div
                              className={`text-base font-bold tabular-nums ${themeStyle.accentText}`}
                            >
                              {u.v}
                            </div>
                            <div className={`text-xs ${themeStyle.subColor}`}>
                              {u.l}
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </TiltCard>

                <div className="sm:col-span-5 flex flex-col gap-3.5">
                  <TiltCard className="flex-1" disabled={reduceMotion}>
                    <div className="h-full rounded-2xl border border-[#D4A553]/40 bg-[#12110F]/90 backdrop-blur-md p-5 flex flex-col items-center justify-between text-center space-y-4 shadow-2xl">
                      <div className="w-full flex items-center justify-between gap-2 text-sm">
                        <span className="font-semibold text-[#F2CA74]">
                          بطاقة الدخول
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#F2CA74]/15 border border-[#F2CA74]/35 text-xs text-[#F2CA74]">
                          كبار الشخصيات
                        </span>
                      </div>

                      <div className="relative p-2 rounded-xl bg-white border-2 border-[#D4A553] overflow-hidden">
                        <QRCodeSVG
                          value="ARHBOO-849201"
                          size={88}
                          fgColor="#14110B"
                          title="رمز بطاقة دخول تجريبية"
                        />
                        {!reduceMotion && (
                          <motion.div
                            animate={{ y: [0, 96, 0] }}
                            transition={{
                              duration: 2.6,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="pointer-events-none absolute top-1 left-1 right-1 h-0.5 bg-[#C8963E]"
                            aria-hidden="true"
                          />
                        )}
                      </div>

                      <div>
                        <div className="text-sm font-semibold text-[#FAF4EC] break-words">
                          عبد الرحمن المنصور
                        </div>
                        <div className="text-xs font-mono text-[#E8C98A] mt-1">
                          ARHBOO-849201
                        </div>
                      </div>
                    </div>
                  </TiltCard>

                  <div className="rounded-xl border border-emerald-800/50 bg-[#101012]/90 backdrop-blur-md px-4 py-3 flex items-center gap-3">
                    <CheckCircle2
                      className="w-5 h-5 text-emerald-400 shrink-0"
                      aria-hidden="true"
                    />
                    <div className="text-right">
                      <div className="text-sm font-semibold text-zinc-100">
                        تم التحقق على البوابة
                      </div>
                      <div className="text-xs text-[#C4BAA9] mt-0.5">
                        تحديث فوري في لوحة التحكم
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Occasions marquee (static when reduced motion is preferred) */}
        <div className="border-b border-[#D4A553]/15 bg-[#0C0C0B] py-4 overflow-hidden">
          {reduceMotion ? (
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 px-5">
              {MARQUEE_ITEMS.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-8 text-lg text-[#E3DACB]"
                  style={{ fontFamily: "'Amiri', serif" }}
                >
                  <span>{item}</span>
                  <span className="text-[#F2CA74] text-xs" aria-hidden="true">
                    ◆
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <motion.div
              animate={{ x: ['0%', '50%'] }}
              transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
              className="flex items-center gap-10 whitespace-nowrap w-max"
              aria-hidden="true"
            >
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
                (item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    className="flex items-center gap-10 text-lg text-[#E3DACB]"
                    style={{ fontFamily: "'Amiri', serif" }}
                  >
                    <span>{item}</span>
                    <span className="text-[#F2CA74] text-xs">◆</span>
                  </div>
                )
              )}
            </motion.div>
          )}
        </div>

        {/* ========================= TEMPLATE SHOWCASE ========================= */}
        <section id="templates" className="max-w-6xl mx-auto px-5 py-20 md:py-24 scroll-mt-20">
          <motion.div {...fadeUp()} className="max-w-2xl space-y-3">
            <span className="text-sm font-semibold tracking-wide text-[#E8C98A]">
              مكتبة التصاميم
            </span>
            <h2
              className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-snug"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              لكل مناسبةٍ طابعها
              <span className="text-[#F2CA74]"> ولكل ذوقٍ تصميمه</span>
            </h2>
            <p className="text-base text-[#D5CCC0] leading-relaxed">
              اتجاهات فنية كاملة لا مجرد تغيير ألوان: لكل تصميم خطه وصياغته
              ومزاجه، وتخصصه بالأسماء والنصوص والأقسام التي تليق بمناسبتك.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {BUILTIN_TEMPLATES.map((template, idx) => {
              const vars = template.vars
              return (
                <motion.article
                  key={template.id}
                  {...fadeUp(Math.min(idx, 4) * 0.06)}
                  className="group rounded-2xl border border-white/[0.08] bg-[#101012] overflow-hidden flex flex-col"
                >
                  <div
                    className="relative aspect-[3/4] flex flex-col items-center justify-center text-center px-4 py-6 gap-2.5 bg-cover bg-center"
                    style={{
                      backgroundColor: vars['--cloth'],
                      backgroundImage: vars['--tpl-bg'],
                      color: vars['--ivory'],
                    }}
                    aria-hidden="true"
                  >
                    {vars['--tpl-scrim'] && (
                      <span
                        className="absolute inset-0"
                        style={{ background: vars['--tpl-scrim'] }}
                      />
                    )}
                    <span
                      className="relative text-xs"
                      style={{ color: vars['--gold-l'] || vars['--gold'] }}
                    >
                      {template.copy.kicker}
                    </span>
                    <span
                      className="relative text-2xl font-bold leading-snug break-words"
                      style={{ fontFamily: template.fonts.display }}
                    >
                      فيصل ونورة
                    </span>
                    <span
                      className="relative block h-px w-12"
                      style={{ background: vars['--gold-l'] || vars['--gold'] }}
                    />
                    <span
                      className="relative text-xs"
                      style={{ color: vars['--muted'] }}
                    >
                      {template.copy.openHint}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5 flex-1">
                    <h3 className="text-base font-bold text-[#FAF4EC]">
                      {template.name}
                      <span className="mr-2 text-xs font-medium text-[#E8C98A]">
                        {template.family === 'image' ? 'تصميم صوري' : 'تصميم خطي'}
                      </span>
                    </h3>
                    <p className="text-sm text-[#D5CCC0] leading-relaxed">
                      {TEMPLATE_SHOWCASE_COPY[template.id] ?? template.blurb}
                    </p>
                  </div>
                </motion.article>
              )
            })}
          </div>

          <motion.p {...fadeUp()} className="mt-8 text-base text-[#D5CCC0]">
            ولم تجد طابعك بعد؟{' '}
            <button
              type="button"
              onClick={onOpenLogin}
              className="font-bold text-[#F2CA74] underline decoration-[#D4A553]/50 underline-offset-4 hover:decoration-[#F2CA74] cursor-pointer"
            >
              صمّم دعوتك الخاصة
            </button>{' '}
            بألوانك وخطوطك من داخل المنصة.
          </motion.p>
        </section>

        {/* ============================== FEATURES ============================== */}
        <section
          id="features"
          className="border-y border-white/[0.06] bg-[#0C0C0B] py-20 md:py-24 px-5 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <motion.div
                {...fadeUp()}
                className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-[#D4A553]/30"
              >
                <img
                  src="/images/royal-stationery.jpg"
                  alt="دعوة ملكية فاخرة بلمسات ذهبية من أرحبوا"
                  width={1152}
                  height={864}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-[340px] sm:h-[440px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080809]/90 via-transparent to-transparent" aria-hidden="true" />
                <div className="absolute bottom-5 right-5 left-5 flex items-center justify-between gap-4 rounded-xl border border-[#D4A553]/30 bg-[#0C0C0B]/85 backdrop-blur-md px-4 py-3">
                  <div>
                    <div className="text-sm font-bold text-[#F2CA74]">
                      بصمة البشت والزري الذهبي
                    </div>
                    <div className="text-sm text-[#E3DACB] mt-0.5">
                      تصاميم عربية أصيلة تُصاغ بأدق التفاصيل
                    </div>
                  </div>
                  <QrCode className="w-6 h-6 text-[#F2CA74] shrink-0" aria-hidden="true" />
                </div>
              </motion.div>

              <div className="lg:col-span-7 space-y-6">
                <motion.div {...fadeUp()} className="space-y-3">
                  <span className="text-sm font-semibold tracking-wide text-[#E8C98A]">
                    لماذا أرحبوا؟
                  </span>
                  <h2
                    className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-snug"
                    style={{ fontFamily: "'Amiri', serif" }}
                  >
                    الانطباع الأول يبدأ قبل أن تفتح القاعة أبوابها
                  </h2>
                  <p className="text-base text-[#D5CCC0] leading-relaxed max-w-2xl">
                    تجمع أرحبوا بين هيبة الدعوات الورقية الفاخرة وذكاء
                    المنصات الرقمية؛ فكل ضيف يحمل دعوته الشخصية في هاتفه،
                    ويُستقبل على البوابة بسلاسة تامة.
                  </p>
                </motion.div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {FEATURES.map((feature, idx) => (
                    <motion.div
                      key={feature.title}
                      {...fadeUp(Math.min(idx, 3) * 0.06)}
                      className="rounded-2xl border border-white/[0.08] bg-[#101012] p-5 space-y-2.5"
                    >
                      <feature.icon
                        className="w-6 h-6 text-[#F2CA74]"
                        aria-hidden="true"
                      />
                      <h3 className="text-base font-bold text-[#FAF4EC]">
                        {feature.title}
                      </h3>
                      <p className="text-sm text-[#D5CCC0] leading-relaxed">
                        {feature.desc}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================ GUEST JOURNEY ============================ */}
        <section id="story" className="py-20 md:py-24 px-5 scroll-mt-20">
          <div className="max-w-6xl mx-auto space-y-12">
            <motion.div {...fadeUp()} className="max-w-2xl space-y-3">
              <span className="text-sm font-semibold tracking-wide text-[#E8C98A]">
                رحلة الضيف
              </span>
              <h2
                className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-snug"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                هكذا يعيش ضيفك كل لحظة
                <span className="text-[#F2CA74]"> من الرسالة حتى البوابة</span>
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-3">
                {STORY_STEPS.map((step) => {
                  const active = activeStory === step.id
                  return (
                    <button
                      key={step.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setActiveStory(step.id)}
                      className={`w-full min-h-11 text-right rounded-2xl border p-5 transition-colors cursor-pointer relative overflow-hidden ${
                        active
                          ? 'border-[#F2CA74]/55 bg-[#141311]'
                          : 'border-white/[0.07] bg-[#0A0A0B] hover:border-white/20'
                      }`}
                    >
                      {active && (
                        <span
                          className="absolute top-3 bottom-3 right-0 w-1 rounded-l-full bg-[#F2CA74]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="flex items-start gap-4">
                        <span
                          className={`text-2xl font-semibold tabular-nums ${
                            active ? 'text-[#F2CA74]' : 'text-[#B4AA9B]'
                          }`}
                        >
                          {step.number}
                        </span>
                        <span className="space-y-1.5">
                          <span className="block text-sm font-medium text-[#E8C98A]">
                            {step.tag}
                          </span>
                          <span className="block text-lg font-bold text-[#FAF4EC]">
                            {step.title}
                          </span>
                          <span className="block text-sm text-[#D5CCC0] leading-relaxed">
                            {step.description}
                          </span>
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="lg:col-span-6 flex justify-center">
                <div className="w-full max-w-[330px] rounded-[38px] border-2 border-[#D4A553]/40 bg-[#121110] p-3.5 shadow-2xl">
                  <div className="w-20 h-1.5 rounded-full bg-zinc-800 mx-auto mb-3" aria-hidden="true" />
                  <div className="rounded-[28px] border border-white/[0.06] bg-[#09090B] min-h-[430px] p-5 flex flex-col justify-between overflow-hidden">
                    <AnimatePresence mode="wait">
                      {activeStory === 'whatsapp' && (
                        <motion.div
                          key="phone-whatsapp"
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -18 }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="space-y-4 my-auto"
                        >
                          <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-800">
                            <div className="w-10 h-10 rounded-full bg-emerald-950 border border-emerald-700/50 flex items-center justify-center text-emerald-400">
                              <MessageCircle className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <div>
                              <div className="text-sm font-bold text-zinc-100">
                                دعوة عبر واتساب
                              </div>
                              <div className="text-xs text-emerald-300 mt-0.5">
                                رسالة شخصية فورية
                              </div>
                            </div>
                          </div>

                          <div className="rounded-2xl rounded-tr-sm border border-emerald-900/50 bg-[#0E1B16] p-4 space-y-2.5 text-sm leading-relaxed">
                            <p className="text-zinc-100 font-medium">
                              أهلاً بك يا أستاذ عبد الرحمن
                            </p>
                            <p className="text-zinc-200">
                              يسعدنا تشريفك لحضور{' '}
                              <span className="text-[#F2CA74] font-semibold">
                                زفاف فيصل ونورة
                              </span>
                              . افتح رابطك الخاص لتأكيد الحضور واستلام بطاقة
                              الدخول:
                            </p>
                            <div
                              dir="ltr"
                              className="px-2.5 py-2 rounded bg-black/40 text-xs font-mono text-[#F2CA74] truncate"
                            >
                              arhboo.web.app/invite/…
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeStory === 'envelope' && (
                        <motion.div
                          key="phone-envelope"
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -18 }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="text-center space-y-5 my-auto"
                        >
                          <div className="mx-auto w-16 h-16 rounded-t-full rounded-b-xl border border-[#D4A553]/50 bg-[#171613] p-2.5 flex items-center justify-center">
                            <img
                              src="/logo.png"
                              alt=""
                              width={64}
                              height={64}
                              loading="lazy"
                              className="w-full h-full object-contain"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <div className="text-sm text-[#E8C98A]">
                              بكل الود والتقدير نتشرف بدعوتكم
                            </div>
                            <div
                              className="text-3xl font-bold text-[#FAF4EC]"
                              style={{ fontFamily: "'Amiri', serif" }}
                            >
                              فيصل ونورة
                            </div>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {['18 يوم', '06 ساعة', '24 دقيقة', '15 ثانية'].map(
                              (t) => (
                                <div
                                  key={t}
                                  className="rounded-lg border border-[#D4A553]/25 bg-[#141311] py-2 text-xs text-[#F2CA74] tabular-nums"
                                >
                                  {t}
                                </div>
                              )
                            )}
                          </div>
                          <div className="min-h-11 rounded-full bg-[#F2CA74] text-[#14110B] text-sm font-bold flex items-center justify-center">
                            افتح الدعوة
                          </div>
                        </motion.div>
                      )}

                      {activeStory === 'rsvp' && (
                        <motion.div
                          key="phone-rsvp"
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -18 }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="space-y-4 my-auto"
                        >
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2CA74]">
                            <UserCheck className="w-5 h-5" aria-hidden="true" />
                            <span>تأكيد التشريف والمرافقين</span>
                          </div>
                          <div className="rounded-xl border border-zinc-800 bg-[#141311] p-4 space-y-3 text-sm">
                            <div className="flex justify-between gap-3 text-zinc-200">
                              <span>الضيف</span>
                              <span className="font-semibold text-[#FAF4EC] break-words">
                                الأستاذ عبد الرحمن
                              </span>
                            </div>
                            <div className="flex justify-between gap-3 text-zinc-200">
                              <span>المرافقون</span>
                              <span className="text-[#F2CA74] font-semibold">
                                مرافقان
                              </span>
                            </div>
                            <div className="flex justify-between gap-3 text-zinc-200">
                              <span>الضيافة</span>
                              <span className="text-zinc-100">
                                مجلس كبار الشخصيات
                              </span>
                            </div>
                          </div>
                          <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 p-3.5 flex items-center gap-2 text-sm text-emerald-200">
                            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>تم تأكيد حضورك وإصدار بطاقة الدخول</span>
                          </div>
                        </motion.div>
                      )}

                      {activeStory === 'gate' && (
                        <motion.div
                          key="phone-gate"
                          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduceMotion ? undefined : { opacity: 0, y: -18 }}
                          transition={{ duration: 0.35, ease: EASE_LUXURY }}
                          className="text-center space-y-5 my-auto"
                        >
                          <div className="inline-flex items-center gap-1.5 text-sm text-[#F2CA74]">
                            <ScanLine className="w-5 h-5" aria-hidden="true" />
                            <span>تطبيق البوابة للمشرفين</span>
                          </div>
                          <div className="relative mx-auto w-fit p-3 rounded-2xl bg-white border-2 border-[#F2CA74] overflow-hidden">
                            <QRCodeSVG
                              value="ARH-94K2X8"
                              size={112}
                              fgColor="#14110B"
                              title="رمز بطاقة دخول تجريبية"
                            />
                            {!reduceMotion && (
                              <motion.div
                                animate={{ y: [0, 118, 0] }}
                                transition={{
                                  duration: 2.2,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="pointer-events-none absolute top-1 left-1 right-1 h-0.5 bg-emerald-500"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-3.5 space-y-1">
                            <div className="text-sm font-bold text-emerald-200">
                              تم التحقق بنجاح
                            </div>
                            <div className="text-sm text-zinc-200">
                              الأستاذ عبد الرحمن • مسموح بالدخول
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center justify-center gap-1 pt-4">
                      {STORY_STEPS.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          aria-label={`الخطوة: ${s.tag}`}
                          aria-pressed={activeStory === s.id}
                          onClick={() => setActiveStory(s.id)}
                          className="min-h-11 min-w-11 flex items-center justify-center cursor-pointer"
                        >
                          <span
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                              activeStory === s.id
                                ? 'w-6 bg-[#F2CA74]'
                                : 'w-1.5 bg-zinc-500'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =============================== PRICING =============================== */}
        <section
          id="pricing"
          className="border-y border-white/[0.06] bg-[#0C0C0B] py-20 md:py-24 px-5 scroll-mt-20"
        >
          <div className="max-w-6xl mx-auto space-y-12">
            <motion.div {...fadeUp()} className="text-center space-y-3">
              <span className="text-sm font-semibold tracking-wide text-[#E8C98A]">
                الباقات والأسعار
              </span>
              <h2
                className="text-3xl sm:text-5xl font-bold text-[#FAF4EC]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                استثمر في انطباعٍ لا يُنسى
              </h2>
              <p className="text-base text-[#D5CCC0] max-w-2xl mx-auto leading-relaxed">
                اختر الباقة التي تناسب حجم مناسبتك، وابدأ بتصميم دعوتك
                وإرسالها لضيوفك من لوحة واحدة.
              </p>
            </motion.div>

            {plans.length === 0 ? (
              <p className="text-center text-base text-[#D5CCC0]" role="status">
                تُحمّل الباقات الآن، وستظهر هنا فور توفرها.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                {plans.map((plan, idx) => {
                  const isPopular = Boolean(plan.metadata?.popular)
                  const features = planFeatures(plan)
                  return (
                    <motion.article
                      key={plan.id}
                      {...fadeUp(Math.min(idx, 2) * 0.08)}
                      className={`rounded-2xl border p-6 flex flex-col bg-[#101012] ${
                        isPopular
                          ? 'border-[#F2CA74]/65 shadow-[0_0_40px_rgba(242,202,116,0.08)]'
                          : 'border-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 min-h-16">
                        <div>
                          <h3 className="text-lg font-bold text-[#FAF4EC]">
                            {plan.name}
                          </h3>
                          {plan.description && (
                            <p className="text-sm text-[#D5CCC0] mt-1 leading-relaxed">
                              {plan.description}
                            </p>
                          )}
                        </div>
                        {isPopular && (
                          <span className="px-3 py-1 rounded-full bg-[#F2CA74]/15 border border-[#F2CA74]/40 text-xs font-semibold text-[#F2CA74] shrink-0">
                            الأكثر اختياراً
                          </span>
                        )}
                      </div>

                      <div className="flex items-baseline gap-2 py-5">
                        <span className="text-4xl font-bold text-[#F2CA74] tabular-nums whitespace-nowrap">
                          {plan.price.toLocaleString('en-US')}
                        </span>
                        <span className="text-sm text-[#D5CCC0]">
                          {plan.currency === 'SAR' ? 'ر.س' : plan.currency} /{' '}
                          {intervalLabel(plan)}
                        </span>
                      </div>

                      <ul className="space-y-3 pt-5 border-t border-white/[0.07] flex-1">
                        {features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-sm text-[#E3DACB] leading-relaxed"
                          >
                            <Check
                              className="w-4 h-4 text-[#F2CA74] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        onClick={onOpenLogin}
                        aria-label={`ابدأ بباقة ${plan.name}`}
                        className={`mt-7 w-full min-h-12 rounded-full text-base font-bold transition cursor-pointer ${
                          isPopular
                            ? 'bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] hover:brightness-105'
                            : 'border border-[#D4A553]/40 bg-[#09090B] text-[#FAF4EC] hover:border-[#F2CA74] hover:text-[#F2CA74]'
                        }`}
                      >
                        ابدأ بهذه الباقة
                      </button>
                    </motion.article>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        {/* ================================= FAQ ================================= */}
        <section id="faq" className="max-w-4xl mx-auto px-5 py-20 md:py-24 scroll-mt-20">
          <motion.div {...fadeUp()} className="text-center space-y-3">
            <span className="text-sm font-semibold tracking-wide text-[#E8C98A]">
              الأسئلة الشائعة
            </span>
            <h2
              className="text-3xl sm:text-5xl font-bold text-[#FAF4EC]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              كل ما تريد معرفته قبل أن تبدأ
            </h2>
          </motion.div>

          <div className="mt-12 space-y-3">
            {FAQS.map((faq) => (
              <details
                key={faq.q}
                className="group rounded-2xl border border-white/[0.08] bg-[#101012] px-6"
              >
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-bold text-[#FAF4EC] [&::-webkit-details-marker]:hidden">
                  <span>{faq.q}</span>
                  <span
                    className="text-[#F2CA74] text-xl leading-none transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    +
                  </span>
                </summary>
                <p className="pb-6 text-base text-[#D5CCC0] leading-relaxed">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* =============================== FINAL CTA =============================== */}
        <section className="border-t border-[#D4A553]/20 bg-[#0C0C0B] px-5 py-20 text-center">
          <motion.div {...fadeUp()} className="max-w-2xl mx-auto space-y-6">
            <ShieldCheck
              className="mx-auto w-8 h-8 text-[#F2CA74]"
              aria-hidden="true"
            />
            <h2
              className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-snug"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              حيث تبدأ الفخامة قبل وصول الضيف
            </h2>
            <p className="text-base sm:text-lg text-[#D5CCC0] leading-relaxed">
              صمّم دعوتك، أرسلها باسم كل ضيف، واستقبلهم على البوابة بثقة
              وهدوء يليقان بمناسبتك.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenLogin}
                className="min-h-12 px-8 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-base font-bold inline-flex items-center gap-2 hover:brightness-105 transition cursor-pointer"
              >
                <span>ابدأ مناسبتك الآن</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href="#templates"
                className="min-h-12 px-8 rounded-full border border-[#D4A553]/50 text-[#FAF4EC] text-base font-semibold inline-flex items-center hover:border-[#F2CA74] hover:text-[#F2CA74] transition"
              >
                تصفح التصاميم أولاً
              </a>
            </div>
          </motion.div>
        </section>
      </main>

      {/* ================================ FOOTER ================================ */}
      <footer className="border-t border-white/[0.06] bg-[#080809] px-5 py-14">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-t-full rounded-b-md border border-[#D4A553]/40 bg-[#141311] p-1 flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt=""
                  width={44}
                  height={44}
                  loading="lazy"
                  className="w-full h-full object-contain"
                />
              </span>
              <span
                className="text-2xl font-bold text-[#FAF4EC]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                أرحبوا
              </span>
            </div>
            <p className="text-sm text-[#D5CCC0] leading-relaxed max-w-xs">
              منصة عربية للدعوات الذكية: تصميم فاخر، رابط شخصي لكل ضيف،
              تأكيد حضور، وبطاقة دخول تُستقبل بها ضيوفك بلا ازدحام.
            </p>
          </div>

          <nav aria-label="روابط المنصة" className="space-y-3">
            <h3 className="text-base font-bold text-[#FAF4EC]">المنصة</h3>
            <ul className="space-y-1 text-sm text-[#D5CCC0]">
              <li>
                <a href="#templates" className="inline-block py-1.5 hover:text-[#F2CA74] transition-colors">
                  مكتبة التصاميم
                </a>
              </li>
              <li>
                <a href="#features" className="inline-block py-1.5 hover:text-[#F2CA74] transition-colors">
                  المزايا
                </a>
              </li>
              <li>
                <a href="#story" className="inline-block py-1.5 hover:text-[#F2CA74] transition-colors">
                  رحلة الضيف
                </a>
              </li>
              <li>
                <a href="#pricing" className="inline-block py-1.5 hover:text-[#F2CA74] transition-colors">
                  الباقات والأسعار
                </a>
              </li>
            </ul>
          </nav>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-[#FAF4EC]">ابدأ الآن</h3>
            <p className="text-sm text-[#D5CCC0] leading-relaxed">
              أنشئ مناسبتك الأولى وصمّم دعوتك وأرسلها لضيوفك من مكان واحد.
            </p>
            <button
              type="button"
              onClick={onOpenLogin}
              className="min-h-11 px-6 rounded-full border border-[#D4A553]/50 text-[#FAF4EC] text-sm font-bold hover:border-[#F2CA74] hover:text-[#F2CA74] transition cursor-pointer"
            >
              تسجيل الدخول أو إنشاء حساب
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#B4AA9B]">
          <span>
            أرحبوا — منصة الدعوات الذكية © {CURRENT_YEAR} جميع
            الحقوق محفوظة
          </span>
          <a href="#faq" className="py-1.5 hover:text-[#F2CA74] transition-colors">
            الأسئلة الشائعة
          </a>
        </div>
      </footer>
    </div>
  )
}
