import React, { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  MapPin,
  MessageCircle,
  QrCode,
  ScanLine,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import type { SubscriptionPlan } from '../types'

interface LandingPageProps {
  plans: SubscriptionPlan[]
  onOpenLogin: () => void
}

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
    subColor: 'text-[#A89F91]',
    accentBg: 'bg-[#171613]',
    accentText: 'text-[#F2CA74]',
    pillBg: 'bg-[#151412] border-[#D4A553]/25',
  },
  emerald_ivory: {
    label: 'زمردي وعاجي',
    cardBg: 'bg-[#F7F0E3]',
    border: 'border-[#123D34]/30',
    titleColor: 'text-[#123D34]',
    subColor: 'text-[#5C5347]',
    accentBg: 'bg-[#123D34]',
    accentText: 'text-[#D4AF37]',
    pillBg: 'bg-white border-[#D4AF37]/35',
  },
  blush_gold: {
    label: 'عاجي ملكي',
    cardBg: 'bg-[#FAF4EC]',
    border: 'border-[#C6975E]/40',
    titleColor: 'text-[#2C221E]',
    subColor: 'text-[#7A6A5E]',
    accentBg: 'bg-[#FFFDFB]',
    accentText: 'text-[#B8864D]',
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
      'يستلم كل ضيف رسالة واتساب مخصصة باسمه تحمل رابطه الفريد، لتعرف بدقة من أكد حضوره ومن اعتذر.',
  },
  {
    id: 'envelope',
    number: '02',
    tag: 'لحظة الانبهار',
    title: 'بوابة فتح ملكية تليق بمناسبتك',
    description:
      'يفتح الرابط فتنكشف له الدعوة بتصميمها الفاخر والعداد التنازلي وخريطة القاعة دون تحميل أي تطبيق.',
  },
  {
    id: 'rsvp',
    number: '03',
    tag: 'تأكيد التشريف',
    title: 'تأكيد الحضور وإصدار البطاقة فوراً',
    description:
      'يحدد حضوره وعدد المرافقين وتفضيلات الضيافة بضغطة، فتصدر له بطاقة دخوله الملكية في اللحظة نفسها.',
  },
  {
    id: 'gate',
    number: '04',
    tag: 'بوابة القاعة',
    title: 'استقبال منظم في 0.4 ثانية',
    description:
      'يمسح مشرف البوابة بطاقة الضيف عبر تطبيق أرحبوا فتُعتمد فوراً وتُحدّث أعداد الحضور في لوحتك لحظياً.',
  },
]

const MARQUEE_ITEMS = [
  'حفلات الزفاف الملكية',
  'القمم والمؤتمرات',
  'حفلات التخرج',
  'المجالس الخاصة',
  'أمسيات التكريم',
  'الفعاليات الرسمية',
]

/** Interactive 3D perspective card with real mouse-tracking tilt + gold foil glare */
const TiltCard: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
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
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative h-full w-full"
      >
        {children}
        <motion.div
          style={{ background: glareBg }}
          className="pointer-events-none absolute inset-0 rounded-2xl"
        />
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
    const id = window.setInterval(() => {
      setTickSec((s) => (s === 0 ? 59 : s - 1))
    }, 1000)
    return () => window.clearInterval(id)
  }, [])

  const themeStyle = HERO_THEMES[heroTheme]

  return (
    <div
      className="min-h-screen bg-[#080809] text-[#F5EFE6] selection:bg-[#F2CA74]/25 overflow-x-clip"
      style={{ fontFamily: "'Tajawal', sans-serif" }}
    >
      {/* Top Scroll Progress Gold Thread */}
      <motion.div
        style={{ scaleX, transformOrigin: '100% 50%' }}
        className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-gradient-to-l from-[#C8963E] via-[#F2CA74] to-[#C8963E]"
      />

      {/* Sticky Editorial Navbar */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE_LUXURY }}
        className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#080809]/80 backdrop-blur-xl"
      >
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-t-full rounded-b-md border border-[#D4A553]/50 bg-[#141311] p-1 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="شعار أرحبوا"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div
                className="text-xl font-bold text-[#FAF4EC] leading-none"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                أرحبوا
              </div>
              <div className="text-[10px] text-[#A89F91] mt-0.5">
                منصة الدعوات الذكية
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#C8BFB3]">
            <a href="#craft" className="hover:text-[#F2CA74] transition-colors">
              الحِرفية
            </a>
            <a href="#story" className="hover:text-[#F2CA74] transition-colors">
              رحلة الضيف
            </a>
            <a href="#pricing" className="hover:text-[#F2CA74] transition-colors">
              الباقات
            </a>
          </nav>

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenLogin}
            className="h-9 px-5 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-xs font-bold hover:brightness-105 transition-all cursor-pointer"
          >
            تسجيل الدخول
          </motion.button>
        </div>
      </motion.header>

      {/* =====================================================================
          HERO: CINEMATIC BALLROOM BACKDROP + 3D MOUSE-TILT INVITATION STAGE
      ===================================================================== */}
      <section
        ref={heroRef}
        className="relative min-h-[86vh] flex items-center border-b border-[#D4A553]/20 overflow-hidden"
      >
        {/* Parallax Art-Directed Ballroom Background */}
        <motion.div
          style={{ scale: bgScale, y: bgY }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src="/images/hero-ballroom.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-[#080809] via-[#080809]/82 to-[#080809]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080809] via-transparent to-[#080809]/60" />
        </motion.div>

        <div className="max-w-6xl mx-auto px-5 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10 w-full">
          {/* Right: Editorial Copy */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.11, delayChildren: 0.08 },
              },
            }}
            className="lg:col-span-6 space-y-6 text-center lg:text-right"
          >
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: EASE_LUXURY },
                },
              }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4A553]/40 bg-[#12110F]/80 backdrop-blur-md text-xs text-[#F2CA74]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>المنصة العربية الأولى للدعوات الخاصة وإدارة البوابة</span>
            </motion.div>

            <motion.h1
              variants={{
                hidden: { opacity: 0, y: 26 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.8, ease: EASE_LUXURY },
                },
              }}
              className="text-4xl sm:text-5xl lg:text-[62px] font-bold text-[#FAF4EC] leading-[1.16]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              دعواتٌ ملكيةٌ تليق
              <span className="block text-[#F2CA74] mt-1">بمقام ضيوفك</span>
            </motion.h1>

            <motion.p
              variants={{
                hidden: { opacity: 0, y: 18 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_LUXURY },
                },
              }}
              className="text-sm sm:text-base text-[#D5CCC0] leading-relaxed max-w-xl mx-auto lg:mx-0"
            >
              صمّم دعوة رقمية فاخرة بهويتك، أرسل رابطاً شخصياً لكل ضيف عبر واتساب، وتابع تأكيدات الحضور واستقبال القاعة ببطاقات دخول ذكية في لحظات.
            </motion.p>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6, ease: EASE_LUXURY },
                },
              }}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                onClick={onOpenLogin}
                className="h-12 px-9 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <span>ابدأ مناسبتك الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </motion.button>
            </motion.div>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 16 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.65, ease: EASE_LUXURY },
                },
              }}
              className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg mx-auto lg:mx-0"
            >
              {[
                { val: '+50,000', label: 'بطاقة دخول صادرة' },
                { val: '0.4 ثانية', label: 'سرعة التحقق بالبوابة' },
                { val: '100%', label: 'تنظيم وخصوصية تامة' },
              ].map((m) => (
                <div key={m.label}>
                  <div className="text-xl font-bold text-[#F2CA74] tabular-nums">
                    {m.val}
                  </div>
                  <div className="text-[11px] text-[#C8BFB3] mt-0.5">
                    {m.label}
                  </div>
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Left: 3D Mouse-Tracking Tilt Stage */}
          <motion.div
            initial={{ opacity: 0, y: 34, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.18, ease: EASE_LUXURY }}
            className="lg:col-span-6 space-y-4"
          >
            {/* Theme Selector Pills */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-medium text-[#D5CCC0]">
                حرّك المؤشر على البطاقة واختر الطابع:
              </span>
              <div className="flex items-center gap-1 p-1 rounded-full bg-[#0C0C0B]/85 backdrop-blur-md border border-[#D4A553]/30">
                {(Object.keys(HERO_THEMES) as HeroThemeKey[]).map((key) => {
                  const active = heroTheme === key
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHeroTheme(key)}
                      className={`relative px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-[#14110B] font-bold'
                          : 'text-[#C8BFB3] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-theme-pill"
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

            {/* Dual 3D Tilt Stage */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
              <TiltCard className="sm:col-span-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroTheme}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.32, ease: EASE_LUXURY }}
                    className={`h-full rounded-2xl border ${themeStyle.border} ${themeStyle.cardBg} backdrop-blur-md p-6 text-center flex flex-col justify-between space-y-4 shadow-2xl`}
                  >
                    <div className="space-y-3">
                      <div
                        className={`mx-auto w-14 h-14 rounded-t-full rounded-b-lg border ${themeStyle.border} ${themeStyle.accentBg} p-2 flex items-center justify-center`}
                      >
                        <img
                          src="/logo.png"
                          alt="أرحبوا"
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div
                        className={`text-[11px] font-medium ${themeStyle.accentText}`}
                      >
                        بكل الود والتقدير نتشرف بدعوتكم
                      </div>
                      <div
                        className={`text-3xl font-bold ${themeStyle.titleColor}`}
                        style={{ fontFamily: "'Amiri', serif" }}
                      >
                        فيصل & نورة
                      </div>
                      <div
                        className={`text-xs flex items-center justify-center gap-1 ${themeStyle.subColor}`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>قاعة المملكة للاحتفالات — الرياض</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 pt-2">
                      {[
                        { v: '18', l: 'يوم' },
                        { v: '06', l: 'ساعة' },
                        { v: '24', l: 'دقيقة' },
                        { v: String(tickSec).padStart(2, '0'), l: 'ثانية' },
                      ].map((u) => (
                        <div
                          key={u.l}
                          className={`rounded-lg border py-1.5 ${themeStyle.pillBg}`}
                        >
                          <div
                            className={`text-sm font-bold tabular-nums ${themeStyle.accentText}`}
                          >
                            {u.v}
                          </div>
                          <div className={`text-[10px] ${themeStyle.subColor}`}>
                            {u.l}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </TiltCard>

              {/* Floating Royal Entry Pass with Laser Scan */}
              <div className="sm:col-span-5 flex flex-col gap-3.5">
                <TiltCard className="flex-1">
                  <div className="h-full rounded-2xl border border-[#D4A553]/40 bg-[#12110F]/90 backdrop-blur-md p-4 flex flex-col items-center justify-between text-center space-y-3 shadow-2xl">
                    <div className="w-full flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#F2CA74]">
                        بطاقة الدخول
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F2CA74]/15 border border-[#F2CA74]/35 text-[10px] text-[#F2CA74]">
                        كبار الشخصيات
                      </span>
                    </div>

                    <div className="relative p-2 rounded-xl bg-white border-2 border-[#D4A553] overflow-hidden">
                      <QRCodeSVG
                        value="ARHBOO-849201"
                        size={88}
                        fgColor="#14110B"
                      />
                      <motion.div
                        animate={{ y: [0, 96, 0] }}
                        transition={{
                          duration: 2.6,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="pointer-events-none absolute top-1 left-1 right-1 h-0.5 bg-[#C8963E]"
                      />
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#FAF4EC]">
                        عبد الرحمن المنصور
                      </div>
                      <div className="text-[10px] font-mono text-[#D4A553] mt-0.5">
                        ARHBOO-849201
                      </div>
                    </div>
                  </div>
                </TiltCard>

                <div className="rounded-xl border border-emerald-800/50 bg-[#101012]/90 backdrop-blur-md px-3.5 py-2.5 flex items-center gap-2.5">
                  <motion.div
                    animate={{ scale: [1, 1.18, 1] }}
                    transition={{ duration: 2.2, repeat: Infinity }}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  </motion.div>
                  <div className="text-right">
                    <div className="text-[11px] font-semibold text-zinc-100">
                      تم التحقق على البوابة
                    </div>
                    <div className="text-[10px] text-zinc-400">
                      تحديث فوري في لوحة التحكم
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          INFINITE LUXURY EDITORIAL MARQUEE
      ===================================================================== */}
      <div className="border-b border-[#D4A553]/15 bg-[#0C0C0B] py-4 overflow-hidden">
        <motion.div
          animate={{ x: ['0%', '50%'] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
          className="flex items-center gap-10 whitespace-nowrap w-max"
        >
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
            (item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex items-center gap-10 text-lg text-[#D5CCC0]"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                <span>{item}</span>
                <span className="text-[#F2CA74] text-xs">◆</span>
              </div>
            )
          )}
        </motion.div>
      </div>

      {/* =====================================================================
          EDITORIAL CRAFTSMANSHIP SPREAD (BESPOKE FLATLAY PHOTOGRAPHY)
      ===================================================================== */}
      <section id="craft" className="max-w-6xl mx-auto px-5 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, ease: EASE_LUXURY }}
            className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-[#D4A553]/30"
          >
            <img
              src="/images/royal-stationery.jpg"
              alt="فخامة الدعوة الملكية من أرحبوا"
              className="w-full h-[380px] sm:h-[440px] object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080809]/90 via-transparent to-transparent" />
            <div className="absolute bottom-5 right-5 left-5 flex items-center justify-between gap-4 rounded-xl border border-[#D4A553]/30 bg-[#0C0C0B]/85 backdrop-blur-md px-4 py-3">
              <div>
                <div className="text-xs font-bold text-[#F2CA74]">
                  بصمة البشت والزري الذهبي
                </div>
                <div className="text-[11px] text-[#C8BFB3]">
                  تصاميم عربية أصيلة تُصاغ بأدق التفاصيل
                </div>
              </div>
              <QrCode className="w-5 h-5 text-[#F2CA74] shrink-0" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.75, delay: 0.12, ease: EASE_LUXURY }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="text-xs tracking-widest text-[#D4A553]">
              لماذا أرحبوا؟
            </span>
            <h2
              className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-tight"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              الانطباع الأول يبدأ قبل أن تفتح القاعة أبوابها
            </h2>
            <p className="text-sm text-[#A89F91] leading-relaxed">
              تجمع أرحبوا بين هيبة الدعوات الورقية الفاخرة وذكاء المنصات الرقمية؛ فكل ضيف يحمل دعوته الشخصية في هاتفه، ويُستقبل على البوابة بسلاسة تامة.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {[
                {
                  title: 'روابط خاصة لكل مدعو',
                  desc: 'تعرّف على كل من أكد حضوره أو اعتذر بالاسم وعدد المرافقين.',
                },
                {
                  title: 'تأكيد حضور وتفضيلات ضيافة',
                  desc: 'تخصيص مجالس كبار الشخصيات وتفاصيل الضيافة مسبقاً.',
                },
                {
                  title: 'بوابة دخول سريعة ومنظمة',
                  desc: 'تحقق فوري من البطاقات عبر تطبيق المشرفين دون ازدحام.',
                },
                {
                  title: 'سجل تهاني دائم',
                  desc: 'احفظ كلمات الأحبة والتهاني لتبقى ذكرى خالدة لمناسبتك.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/[0.08] bg-[#101012] p-4 space-y-1.5"
                >
                  <div className="text-xs font-bold text-[#F2CA74]">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#A89F91] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* =====================================================================
          INTERACTIVE STORYBOARD (LIVE PHONE SIMULATOR)
      ===================================================================== */}
      <section
        id="story"
        className="border-y border-white/[0.06] bg-[#0C0C0B] py-24 px-5"
      >
        <div className="max-w-6xl mx-auto space-y-14">
          <div className="max-w-2xl space-y-3">
            <span className="text-xs tracking-widest text-[#D4A553]">
              رحلة الضيف
            </span>
            <h2
              className="text-3xl sm:text-5xl font-bold text-[#FAF4EC] leading-tight"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              هكذا يعيش ضيفك كل لحظة
              <span className="text-[#F2CA74]"> من الرسالة حتى البوابة</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-3">
              {STORY_STEPS.map((step) => {
                const active = activeStory === step.id
                return (
                  <motion.button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStory(step.id)}
                    whileHover={{ x: -4 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className={`w-full text-right rounded-2xl border p-5 transition-colors cursor-pointer relative overflow-hidden ${
                      active
                        ? 'border-[#F2CA74]/55 bg-[#141311]'
                        : 'border-white/[0.07] bg-[#0A0A0B] hover:border-white/15'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="story-active-bar"
                        transition={{
                          type: 'spring',
                          stiffness: 380,
                          damping: 32,
                        }}
                        className="absolute top-3 bottom-3 right-0 w-1 rounded-l-full bg-[#F2CA74]"
                      />
                    )}
                    <div className="flex items-start gap-4">
                      <span
                        className={`text-2xl font-semibold tabular-nums ${
                          active ? 'text-[#F2CA74]' : 'text-zinc-600'
                        }`}
                        style={{ fontFamily: "'Cormorant Garamond', serif" }}
                      >
                        {step.number}
                      </span>
                      <div className="space-y-1.5">
                        <div className="text-[11px] text-[#D4A553]">
                          {step.tag}
                        </div>
                        <h3 className="text-base font-bold text-[#FAF4EC]">
                          {step.title}
                        </h3>
                        <p className="text-xs text-[#A89F91] leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  </motion.button>
                )
              })}
            </div>

            <div className="lg:col-span-6 flex justify-center">
              <div className="w-full max-w-[330px] rounded-[38px] border-2 border-[#D4A553]/40 bg-[#121110] p-3.5 shadow-2xl">
                <div className="w-20 h-1.5 rounded-full bg-zinc-800 mx-auto mb-3" />
                <div className="rounded-[28px] border border-white/[0.06] bg-[#09090B] min-h-[430px] p-5 flex flex-col justify-between overflow-hidden">
                  <AnimatePresence mode="wait">
                    {activeStory === 'whatsapp' && (
                      <motion.div
                        key="phone-whatsapp"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -18 }}
                        transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        className="space-y-4 my-auto"
                      >
                        <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-800">
                          <div className="w-9 h-9 rounded-full bg-emerald-950 border border-emerald-700/50 flex items-center justify-center text-emerald-400">
                            <MessageCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-zinc-100">
                              دعوة عبر واتساب
                            </div>
                            <div className="text-[10px] text-emerald-400">
                              رسالة شخصية فورية
                            </div>
                          </div>
                        </div>

                        <div className="rounded-2xl rounded-tr-sm border border-emerald-900/50 bg-[#0E1B16] p-4 space-y-2.5 text-xs leading-relaxed">
                          <p className="text-zinc-100 font-medium">
                            أهلاً بك يا أستاذ عبد الرحمن
                          </p>
                          <p className="text-zinc-300">
                            يسعدنا تشريفك لحضور{' '}
                            <span className="text-[#F2CA74] font-semibold">
                              زفاف فيصل ونورة
                            </span>
                            . افتح رابطك الخاص لتأكيد الحضور واستلام بطاقة الدخول:
                          </p>
                          <div
                            dir="ltr"
                            className="px-2.5 py-1.5 rounded bg-black/40 text-[11px] font-mono text-[#F2CA74] truncate"
                          >
                            arhboo.app/?invite=ARH-94K2X8
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {activeStory === 'envelope' && (
                      <motion.div
                        key="phone-envelope"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -18 }}
                        transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        className="text-center space-y-5 my-auto"
                      >
                        <div className="mx-auto w-16 h-16 rounded-t-full rounded-b-xl border border-[#D4A553]/50 bg-[#171613] p-2.5 flex items-center justify-center">
                          <img
                            src="/logo.png"
                            alt="أرحبوا"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-[#D4A553]">
                            بكل الود والتقدير نتشرف بدعوتكم
                          </div>
                          <div
                            className="text-3xl font-bold text-[#FAF4EC]"
                            style={{ fontFamily: "'Amiri', serif" }}
                          >
                            فيصل & نورة
                          </div>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {['18 يوم', '06 س', '24 د', '15 ث'].map((t) => (
                            <div
                              key={t}
                              className="rounded-lg border border-[#D4A553]/25 bg-[#141311] py-2 text-[10px] text-[#F2CA74] tabular-nums"
                            >
                              {t}
                            </div>
                          ))}
                        </div>
                        <div className="h-9 rounded-full bg-[#F2CA74] text-[#14110B] text-xs font-bold flex items-center justify-center">
                          افتح الدعوة
                        </div>
                      </motion.div>
                    )}

                    {activeStory === 'rsvp' && (
                      <motion.div
                        key="phone-rsvp"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -18 }}
                        transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        className="space-y-4 my-auto"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#F2CA74]">
                          <UserCheck className="w-4 h-4" />
                          <span>تأكيد التشريف والمرافقين</span>
                        </div>
                        <div className="rounded-xl border border-zinc-800 bg-[#141311] p-3.5 space-y-2.5 text-xs">
                          <div className="flex justify-between text-zinc-300">
                            <span>الضيف</span>
                            <span className="font-semibold text-[#FAF4EC]">
                              الأستاذ عبد الرحمن
                            </span>
                          </div>
                          <div className="flex justify-between text-zinc-300">
                            <span>المرافقون</span>
                            <span className="text-[#F2CA74] font-semibold">
                              2 مرافق
                            </span>
                          </div>
                          <div className="flex justify-between text-zinc-300">
                            <span>الضيافة</span>
                            <span className="text-zinc-200">
                              مجلس كبار الشخصيات
                            </span>
                          </div>
                        </div>
                        <div className="rounded-xl border border-emerald-900/60 bg-emerald-950/30 p-3 flex items-center gap-2 text-xs text-emerald-300">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>تم تأكيد حضورك وإصدار بطاقة الدخول</span>
                        </div>
                      </motion.div>
                    )}

                    {activeStory === 'gate' && (
                      <motion.div
                        key="phone-gate"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -18 }}
                        transition={{ duration: 0.35, ease: EASE_LUXURY }}
                        className="text-center space-y-5 my-auto"
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs text-[#F2CA74]">
                          <ScanLine className="w-4 h-4" />
                          <span>تطبيق البوابة للمشرفين</span>
                        </div>
                        <div className="relative mx-auto w-fit p-3 rounded-2xl bg-white border-2 border-[#F2CA74] overflow-hidden">
                          <QRCodeSVG
                            value="ARH-94K2X8"
                            size={112}
                            fgColor="#14110B"
                          />
                          <motion.div
                            animate={{ y: [0, 118, 0] }}
                            transition={{
                              duration: 2.2,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="pointer-events-none absolute top-1 left-1 right-1 h-0.5 bg-emerald-500"
                          />
                        </div>
                        <div className="rounded-xl border border-emerald-800/60 bg-emerald-950/40 p-3 space-y-1">
                          <div className="text-xs font-bold text-emerald-300">
                            تم التحقق بنجاح ✓
                          </div>
                          <div className="text-[11px] text-zinc-300">
                            الأستاذ عبد الرحمن • مسموح بالدخول
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex items-center justify-center gap-1.5 pt-4">
                    {STORY_STEPS.map((s) => (
                      <span
                        key={s.id}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          activeStory === s.id
                            ? 'w-6 bg-[#F2CA74]'
                            : 'w-1.5 bg-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          LIVE SUPABASE PRICING PLANS
      ===================================================================== */}
      <section id="pricing" className="max-w-6xl mx-auto px-5 py-24 space-y-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, ease: EASE_LUXURY }}
          className="text-center space-y-2"
        >
          <span className="text-xs tracking-widest text-[#D4A553]">
            الباقات والأسعار
          </span>
          <h2
            className="text-3xl sm:text-5xl font-bold text-[#FAF4EC]"
            style={{ fontFamily: "'Amiri', serif" }}
          >
            استثمر في انطباعٍ لا يُنسى
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan, idx) => {
            const isPopular = Boolean(plan.metadata?.popular)
            const features = plan.metadata?.features || []
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{
                  duration: 0.6,
                  delay: idx * 0.1,
                  ease: EASE_LUXURY,
                }}
                whileHover={{ y: -6 }}
                className={`rounded-2xl border p-6 flex flex-col justify-between space-y-6 bg-[#101012] ${
                  isPopular ? 'border-[#F2CA74]/65' : 'border-white/[0.08]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#FAF4EC]">
                        {plan.name}
                      </h3>
                      <p className="text-xs text-[#A89F91] mt-1">
                        {plan.description}
                      </p>
                    </div>
                    {isPopular && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F2CA74]/15 border border-[#F2CA74]/40 text-[11px] font-medium text-[#F2CA74] shrink-0">
                        الأكثر اختياراً
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-[#F2CA74] tabular-nums whitespace-nowrap">
                      {plan.price}
                    </span>
                    <span className="text-xs text-[#A89F91]">
                      {plan.currency === 'SAR' ? 'ر.س' : plan.currency} / شهرياً
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-white/[0.07]">
                    {features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-[#D5CCC0]"
                      >
                        <Check className="w-3.5 h-3.5 text-[#F2CA74] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={onOpenLogin}
                  className={`w-full h-10 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    isPopular
                      ? 'bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B]'
                      : 'border border-[#D4A553]/35 bg-[#09090B] text-[#FAF4EC] hover:border-[#F2CA74]'
                  }`}
                >
                  ابدأ بهذه الباقة
                </motion.button>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Regal Closing Footer */}
      <footer className="border-t border-white/[0.06] bg-[#080809] py-16 px-5 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-t-full rounded-b-lg border border-[#D4A553]/40 bg-[#141311] p-1.5 flex items-center justify-center">
          <img
            src="/logo.png"
            alt="شعار أرحبوا"
            className="w-full h-full object-contain"
          />
        </div>
        <h2
          className="text-2xl sm:text-3xl font-bold text-[#FAF4EC]"
          style={{ fontFamily: "'Amiri', serif" }}
        >
          أرحبوا — حيث تبدأ الفخامة قبل وصول الضيف
        </h2>
        <motion.button
          type="button"
          whileHover={{ scale: 1.04, y: -2 }}
          whileTap={{ scale: 0.97 }}
          onClick={onOpenLogin}
          className="h-10 px-8 rounded-full bg-gradient-to-r from-[#C8963E] via-[#F2CA74] to-[#C8963E] text-[#14110B] text-xs font-bold cursor-pointer"
        >
          ابدأ مناسبتك الآن
        </motion.button>
        <div className="pt-6 border-t border-white/[0.06] text-xs text-[#7E766B]">
          أرحبوا — منصة الدعوات الذكية • جميع الحقوق محفوظة
        </div>
      </footer>
    </div>
  )
}
