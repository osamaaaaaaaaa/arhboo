import React, { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  hint?: string
}

interface SearchableSelectProps {
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  size?: 'sm' | 'md'
  className?: string
  disabled?: boolean
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = 'اختر من القائمة...',
  searchPlaceholder = 'بحث...',
  size = 'md',
  className = '',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapperRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  const current = options.find((item) => item.value === value)
  const normalized = query.trim().toLowerCase()
  const visibleOptions = options.filter(
    (item) =>
      item.label.toLowerCase().includes(normalized) ||
      (item.hint ? item.hint.toLowerCase().includes(normalized) : false)
  )

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [])

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 15)
      return () => window.clearTimeout(id)
    }
    setQuery('')
  }, [open])

  const controlHeight = size === 'sm' ? 'h-8 text-xs' : 'h-9 text-sm'

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className={`w-full ${controlHeight} px-3 flex items-center justify-between gap-2 rounded-md bg-[#09090B] border border-zinc-800 text-zinc-100 hover:border-zinc-700 focus:outline-none focus:border-zinc-500 transition-colors disabled:opacity-50`}
      >
        <span className={`truncate ${current ? 'text-zinc-100' : 'text-zinc-500'}`}>
          {current ? current.label : placeholder}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[200px] rounded-md bg-[#111114] border border-zinc-800 overflow-hidden">
          <div className="p-1.5 border-b border-zinc-800 flex items-center gap-1.5 bg-[#09090B]">
            <Search className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-zinc-500 hover:text-zinc-200"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="max-h-52 overflow-y-auto py-1">
            {visibleOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-zinc-500 text-center">
                لا توجد نتائج مطابقة
              </div>
            ) : (
              visibleOptions.map((item) => {
                const active = item.value === value
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      onChange(item.value)
                      setOpen(false)
                    }}
                    className={`w-full px-3 py-1.5 text-right flex items-center justify-between gap-2 text-xs transition-colors ${
                      active
                        ? 'bg-zinc-800 text-zinc-100 font-medium'
                        : 'text-zinc-300 hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="truncate">
                      <span>{item.label}</span>
                      {item.hint && (
                        <span className="mr-2 text-[11px] text-zinc-500">
                          {item.hint}
                        </span>
                      )}
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-zinc-100 shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}
