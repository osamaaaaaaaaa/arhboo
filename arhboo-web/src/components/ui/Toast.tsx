import React from 'react'
import { CheckCircle2, Info, XCircle } from 'lucide-react'

export interface ToastItem {
  id: number
  message: string
  type: 'success' | 'error' | 'info'
}

interface ToastContainerProps {
  toasts: ToastItem[]
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts }) => {
  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-5 left-5 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : toast.type === 'error' ? (
            <XCircle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-zinc-300 shrink-0" />
          )

        return (
          <div
            key={toast.id}
            className="animate-fade-up rounded-md border border-zinc-800 bg-[#111114] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-zinc-100 shadow-lg"
          >
            {icon}
            <span className="leading-relaxed">{toast.message}</span>
          </div>
        )
      })}
    </div>
  )
}
