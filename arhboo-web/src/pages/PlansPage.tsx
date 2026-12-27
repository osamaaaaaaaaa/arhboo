import React, { useState } from 'react'
import { Check, Loader2, Sparkles } from 'lucide-react'
import type { SubscriptionPlan } from '../types'

interface PlansPageProps {
  plans: SubscriptionPlan[]
  activePlanCode?: string | null
  onSubscribe?: (plan: SubscriptionPlan) => Promise<void>
}

export const PlansPage: React.FC<PlansPageProps> = ({
  plans,
  activePlanCode,
  onSubscribe,
}) => {
  const [subscribingId, setSubscribingId] = useState<string | null>(null)

  const handleSelect = async (plan: SubscriptionPlan) => {
    if (!onSubscribe) return
    setSubscribingId(plan.id)
    try {
      await onSubscribe(plan)
    } finally {
      setSubscribingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-zinc-100">باقات الاشتراك</h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          باقات موحدة تمنحك كامل الصلاحيات على منصة الويب وتطبيق الجوال معاً
        </p>
      </div>

      {plans.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#111114] p-8 text-center text-xs text-zinc-400">
          لا توجد باقات متاحة حالياً
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const isCurrent = Boolean(activePlanCode && plan.code === activePlanCode)
            const isPopular = Boolean(plan.metadata?.popular)
            const features = plan.metadata?.features || []
            const isBusy = subscribingId === plan.id

            return (
              <div
                key={plan.id}
                className={`rounded-lg border p-5 flex flex-col justify-between space-y-5 bg-[#111114] ${
                  isPopular ? 'border-zinc-500' : 'border-zinc-800'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-zinc-100">
                        {plan.name}
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        {plan.description}
                      </p>
                    </div>
                    {isPopular && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-700 bg-zinc-800 text-[11px] font-medium text-zinc-200 shrink-0">
                        <Sparkles className="w-3 h-3" />
                        الأكثر اختياراً
                      </span>
                    )}
                  </div>

                  <div className="flex items-baseline gap-1.5 pt-1">
                    <span className="text-2xl font-semibold text-zinc-100 tabular-nums whitespace-nowrap">
                      {plan.price}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {plan.currency === 'SAR' ? 'ر.س' : plan.currency} / شهرياً
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800 text-xs">
                    <div className="rounded bg-[#09090B] border border-zinc-800/80 p-2">
                      <div className="text-[11px] text-zinc-500">المناسبات</div>
                      <div className="font-medium text-zinc-200 tabular-nums mt-0.5">
                        {plan.max_events ?? 'غير محدود'}
                      </div>
                    </div>
                    <div className="rounded bg-[#09090B] border border-zinc-800/80 p-2">
                      <div className="text-[11px] text-zinc-500">الضيوف / مناسبة</div>
                      <div className="font-medium text-zinc-200 tabular-nums mt-0.5">
                        {plan.max_guests_per_event ?? 'غير محدود'}
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-2 pt-1">
                    {features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-zinc-300"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || isBusy}
                  onClick={() => handleSelect(plan)}
                  className={`w-full h-9 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    isCurrent
                      ? 'border border-zinc-700 bg-zinc-900 text-zinc-400 cursor-default'
                      : 'bg-zinc-100 text-zinc-950 hover:bg-white cursor-pointer'
                  }`}
                >
                  {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {isCurrent
                      ? 'باقتك الحالية'
                      : activePlanCode
                      ? 'تغيير إلى هذه الباقة'
                      : 'تفعيل الباقة'}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
