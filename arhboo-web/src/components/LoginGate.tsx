import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'
import { backendClient } from '../lib/backend'

interface LoginGateProps {
  onBackHome?: () => void
  authError?: string | null
}

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1]

export const LoginGate: React.FC<LoginGateProps> = ({
  onBackHome,
  authError,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(authError || null)
  const [notice, setNotice] = useState<string | null>(null)

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setMode(next)
    setError(null)
    setNotice(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)

    if (!email.trim()) {
      setError('يرجى إدخال البريد الإلكتروني')
      return
    }

    if (mode === 'forgot') {
      setLoading(true)
      try {
        const { error: resetErr } =
          await backendClient.auth.resetPasswordForEmail(email.trim())
        if (resetErr) {
          setError('تعذر إرسال رابط الاستعادة، تأكد من البريد الإلكتروني')
        } else {
          setNotice('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني.')
        }
      } catch {
        setError('حدث خطأ غير متوقع، حاول مرة أخرى')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!password.trim() || (mode === 'register' && password.length < 6)) {
      setError(
        mode === 'register'
          ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل'
          : 'يرجى إدخال كلمة المرور'
      )
      return
    }

    setLoading(true)
    try {
      if (mode === 'login') {
        const { error: signInError } =
          await backendClient.auth.signInWithPassword({
            email: email.trim(),
            password,
          })
        if (signInError) {
          setError('البريد الإلكتروني أو كلمة المرور غير صحيحة')
        }
      } else {
        const { data, error: signUpError } = await backendClient.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              name: name.trim() || 'مستخدم جديد',
              full_name: name.trim() || 'مستخدم جديد',
              phone: phone.trim() || null,
              role: 'host',
            },
          },
        })
        if (signUpError) {
          setError('تعذر إنشاء الحساب، تأكد من صحة البيانات أو أن البريد غير مسجل مسبقاً')
        } else if (!data.session) {
          setNotice(
            'تم إنشاء الحساب بنجاح. يرجى تأكيد بريدك الإلكتروني ثم تسجيل الدخول.'
          )
          setMode('login')
        }
      }
    } catch {
      setError('حدث خطأ غير متوقع أثناء المصادقة')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#09090B] text-zinc-100 grid grid-cols-1 lg:grid-cols-12"
      style={{ fontFamily: "'Tajawal', sans-serif" }}
    >
      {/* Right Column: Clean Architectural Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 bg-[#09090B] border-l border-zinc-800/80">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-t-full rounded-b-md border border-[#D4A553]/45 bg-[#141311] p-1 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="شعار أرحبوا"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div
                className="text-lg font-bold text-[#FAF4EC] leading-none"
                style={{ fontFamily: "'Amiri', serif" }}
              >
                أرحبوا
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5">
                منصة الدعوات الذكية
              </div>
            </div>
          </div>

          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="h-8 px-3 rounded-md border border-zinc-800 bg-[#111114] hover:bg-zinc-900 text-xs text-zinc-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>الرئيسية</span>
            </button>
          )}
        </div>

        {/* Center Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_SMOOTH }}
          className="w-full max-w-sm mx-auto py-10 space-y-6"
        >
          <div className="space-y-1.5">
            <h1
              className="text-3xl font-bold text-[#FAF4EC]"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              {mode === 'login'
                ? 'تسجيل الدخول'
                : mode === 'register'
                ? 'إنشاء حساب جديد'
                : 'استعادة كلمة المرور'}
            </h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {mode === 'login'
                ? 'أدخل بيانات حسابك للوصول إلى لوحة التحكم وإدارة مناسباتك.'
                : mode === 'register'
                ? 'أنشئ حسابك في ثوانٍ وابدأ تصميم وإرسال دعواتك الخاصة.'
                : 'أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.'}
            </p>
          </div>

          {/* Segmented Mode Switcher (Login / Register) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#111114] border border-zinc-800">
              {[
                { key: 'login' as const, label: 'تسجيل الدخول' },
                { key: 'register' as const, label: 'إنشاء حساب' },
              ].map((tab) => {
                const active = mode === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => switchMode(tab.key)}
                    className={`relative h-8 rounded text-xs font-medium transition-colors cursor-pointer ${
                      active ? 'text-zinc-950 font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded bg-zinc-100"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              {mode === 'register' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      الاسم الكامل
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-zinc-500 absolute right-3 top-2.5" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="مثال: أحمد المنصور"
                        className="w-full h-9 pr-9 pl-3 rounded-md bg-[#111114] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      رقم الجوال (اختياري)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-zinc-500 absolute right-3 top-2.5" />
                      <input
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+966 5X XXX XXXX"
                        className="w-full h-9 pr-9 pl-3 rounded-md bg-[#111114] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 text-left transition-colors"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute right-3 top-2.5" />
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full h-9 pr-9 pl-3 rounded-md bg-[#111114] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 text-left transition-colors"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-300">
                      كلمة المرور
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-[11px] text-[#D4A553] hover:text-[#F2CA74] transition-colors cursor-pointer"
                      >
                        نسيت كلمة المرور؟
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-500 absolute right-3 top-2.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-9 pr-9 pl-9 rounded-md bg-[#111114] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 text-left transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute left-2.5 top-2.5 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-md border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-400">
                  {error}
                </div>
              )}

              {notice && (
                <div className="rounded-md border border-emerald-900/60 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-400">
                  {notice}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 rounded-md bg-zinc-100 text-zinc-950 hover:bg-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>
                  {mode === 'login'
                    ? 'تسجيل الدخول'
                    : mode === 'register'
                    ? 'إنشاء الحساب والمتابعة'
                    : 'إرسال رابط الاستعادة'}
                </span>
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="w-full h-8 text-xs text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
                >
                  العودة إلى تسجيل الدخول
                </button>
              )}
            </motion.form>
          </AnimatePresence>
        </motion.div>

        {/* Bottom Copyright */}
        <div className="text-[11px] text-zinc-500 text-center lg:text-right">
          أرحبوا — منصة الدعوات الذكية وإدارة المناسبات
        </div>
      </div>

      {/* Left Column: Luxury Editorial Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden items-center justify-center p-12 bg-[#0C0C0B]">
        <img
          src="/images/hero-ballroom.jpg"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#09090B] via-[#09090B]/70 to-[#09090B]/40" />

        <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4A553]/35 bg-[#111114]/85 backdrop-blur-md p-8 space-y-6">
          <div className="w-16 h-16 rounded-t-full rounded-b-lg border border-[#D4A553]/50 bg-[#171613] p-2 flex items-center justify-center">
            <img
              src="/logo.png"
              alt="أرحبوا"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="space-y-2">
            <h2
              className="text-3xl font-bold text-[#FAF4EC] leading-snug"
              style={{ fontFamily: "'Amiri', serif" }}
            >
              حيث تبدأ فخامة المناسبة قبل وصول الضيف
            </h2>
            <p className="text-xs text-[#C8BFB3] leading-relaxed">
              منصة موحدة تجمع بين تصميم الدعوات الراقية وإدارة المدعوين وتنظيم بوابة القاعة بسلاسة تامة.
            </p>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-white/10">
            {[
              'رابط شخصي فريد لكل مدعو عبر واتساب',
              'متابعة لحظية للمؤكدين والمعتذرين والمرافقين',
              'بطاقات دخول فورية متصلة بتطبيق البوابة',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2.5 text-xs text-zinc-200"
              >
                <Check className="w-3.5 h-3.5 text-[#F2CA74] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
