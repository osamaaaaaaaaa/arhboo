import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { SubscriptionPlan } from '../types'

interface PlansPageProps {
  plans: SubscriptionPlan[]
  activePlanCode?: string | null
  onSubscribe?: (plan: SubscriptionPlan) => Promise<void>
}

const ar = (v: number | string) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])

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
    <>
      <header className="ldg-head">
        <div>
          <div className="ldg-eyebrow">الاشتراك</div>
          <h1 className="ldg-h1">الباقات</h1>
        </div>
        <p className="ldg-note">باقة واحدة تفتح المنصة والتطبيق مع بعض.</p>
      </header>

      {plans.length === 0 ? (
        <p className="ldg-empty">مفيش باقات متاحة دلوقتي.</p>
      ) : (
        <div className="plan-list">
          {plans.map((plan) => {
            const isCurrent = Boolean(activePlanCode && plan.code === activePlanCode)
            const isPopular = Boolean(plan.metadata?.popular)
            const features = plan.metadata?.features || []
            const isBusy = subscribingId === plan.id

            return (
              <section className={`plan${isPopular ? ' live' : ''}`} key={plan.id}>
                <div className="plan-top">
                  <div>
                    <h2 className="plan-name">
                      {plan.name}
                      {isPopular && <em>الأكثر اختياراً</em>}
                    </h2>
                    <p className="plan-desc">{plan.description}</p>
                  </div>
                  <div className="plan-price">
                    <b>{ar(plan.price)}</b>
                    <span>{plan.currency === 'SAR' ? 'ر.س' : plan.currency} / شهرياً</span>
                  </div>
                </div>

                <div className="plan-limits">
                  <div>
                    <span>المناسبات</span>
                    <b>{plan.max_events != null ? ar(plan.max_events) : 'غير محدود'}</b>
                  </div>
                  <div>
                    <span>الضيوف في المناسبة</span>
                    <b>{plan.max_guests_per_event != null ? ar(plan.max_guests_per_event) : 'غير محدود'}</b>
                  </div>
                </div>

                {features.length > 0 && (
                  <ul className="plan-feats">
                    {features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                )}

                <div className="plan-action">
                  <button
                    type="button"
                    className="ldg-primary"
                    disabled={isCurrent || isBusy}
                    onClick={() => handleSelect(plan)}
                  >
                    {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isCurrent ? 'باقتك الحالية' : activePlanCode ? 'غيّر لهذه الباقة' : 'فعّل الباقة'}
                  </button>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </>
  )
}
