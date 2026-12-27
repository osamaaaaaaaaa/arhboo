import { createClient } from '@supabase/supabase-js'

const BACKEND_URL =
  import.meta.env.VITE_BACKEND_URL || 'https://wukcqkjucrfngdjpvjsv.supabase.co'
const BACKEND_ANON_KEY =
  import.meta.env.VITE_BACKEND_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind1a2Nxa2p1Y3JmbmdkanB2anN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2ODM4OTAsImV4cCI6MjExMzI1OTg5MH0.BNiJ89syPCftvab5JId67o2DBLwkHMp5BofWoKd4m5I'

export const backendClient = createClient(BACKEND_URL, BACKEND_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

export async function uploadEventImage(
  file: File,
  userId: string
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const filePath = `${userId}/${safeName}`

  const { error } = await backendClient.storage
    .from('event-designs')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new Error('تعذر رفع الصورة، تأكد من صلاحية الجلسة وحجم الملف')
  }

  const { data } = backendClient.storage
    .from('event-designs')
    .getPublicUrl(filePath)

  if (!data?.publicUrl) {
    throw new Error('تعذر الحصول على رابط الصورة المرفوعة')
  }

  return data.publicUrl
}
