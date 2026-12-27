import React, { useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2 } from 'lucide-react'
import { uploadEventImage } from '../../lib/backend'

interface ImageUploaderProps {
  value?: string | null
  onChange: (uploadedUrl: string | null) => void
  userId: string
  label?: string
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  value,
  onChange,
  userId,
  label = 'رفع صورة الغلاف',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار ملف صورة صالح')
      return
    }

    setErrorMsg(null)
    setUploading(true)
    try {
      const publicUrl = await uploadEventImage(file, userId)
      onChange(publicUrl)
    } catch {
      setErrorMsg('تعذر رفع الصورة، حاول مرة أخرى')
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {value ? (
        <div className="relative rounded-lg border border-zinc-800 bg-[#09090B] overflow-hidden">
          <img
            src={value}
            alt={label}
            className="w-full h-44 object-cover"
          />
          <div className="p-2.5 flex items-center justify-between border-t border-zinc-800 bg-[#111114]">
            <span className="text-xs text-zinc-400">تم إرفاق الصورة بنجاح</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-7 px-2.5 rounded-md border border-zinc-800 bg-zinc-900 text-xs text-zinc-200 hover:bg-zinc-800 transition-colors"
              >
                تغيير
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="h-7 px-2.5 rounded-md border border-red-900/50 bg-red-950/30 text-xs text-red-400 hover:bg-red-950/50 flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                حذف
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-36 rounded-lg border border-dashed border-zinc-700 bg-[#09090B] hover:border-zinc-500 hover:bg-zinc-900/40 flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50"
        >
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 text-zinc-300 animate-spin" />
              <span className="text-xs text-zinc-400">جاري رفع الصورة...</span>
            </>
          ) : (
            <>
              <ImagePlus className="w-5 h-5 text-zinc-400" />
              <span className="text-xs font-medium text-zinc-200">{label}</span>
              <span className="text-[11px] text-zinc-500">
                اختر صورة من جهازك (PNG, JPG, WEBP)
              </span>
            </>
          )}
        </button>
      )}

      {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
    </div>
  )
}
