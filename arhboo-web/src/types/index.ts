export type UserRole = 'super_admin' | 'admin' | 'host' | 'client' | 'organizer'

export interface UserProfile {
  id: string
  name: string | null
  phone: string | null
  email: string | null
  role: UserRole
  created_at?: string
}

export type EventStatus = 'draft' | 'published' | 'completed'

export type EventCategory = 'wedding' | 'graduation' | 'conference' | 'private_dinner' | 'corporate'

export interface InvitationDesignConfig {
  theme: 'obsidian' | 'emerald_ivory' | 'blush_gold' | 'gold'
  welcomeTitle: string
  hostSignature: string
  coverImage?: string
  showCountdown: boolean
  enableRsvp: boolean
  enableMemoryWall: boolean
  enableSmartPass: boolean
  /** chosen art direction: a built-in template id, or 'custom' */
  templateId?: string
  /** the wording that goes out with the invitation, editable per invitation */
  inviteMessage?: string
  /** a custom design saved on this invitation, rendered like a built-in */
  customTemplate?: import('../templates').InvitationTemplate
}

export interface EventRecord {
  id: string
  user_id: string
  title: string
  description: string | null
  event_date: string
  location: string
  status: EventStatus
  category?: EventCategory
  cover_image?: string | null
  map_url?: string | null
  design_config?: InvitationDesignConfig
  created_at?: string
}

export type GuestStatus = 'pending' | 'confirmed' | 'declined' | 'attended'
export type GuestTier = 'vip' | 'family' | 'friends' | 'work'

export interface GuestRecord {
  id: string
  event_id: string
  name: string
  phone: string
  companions_count: number
  qr_code: string
  invite_token?: string | null
  status: GuestStatus
  tier?: GuestTier
  hospitality_note?: string | null
  checked_in_at?: string | null
  created_at?: string
}

export interface MemoryNote {
  id: string
  event_id: string
  guest_name: string
  message: string
  created_at: string
}

export interface SubscriptionPlan {
  id: string
  code: string
  name: string
  description: string | null
  price: number
  currency: string
  interval: 'monthly' | 'yearly' | 'one_time'
  max_events: number | null
  max_guests_per_event: number | null
  max_assistants: number | null
  can_use_custom_templates: boolean
  can_export_qr: boolean
  can_use_checkin: boolean
  can_remove_branding: boolean
  metadata?: {
    popular?: boolean
    features?: string[]
  }
}

export type AppRoute =
  | { name: 'overview' }
  | { name: 'events' }
  | { name: 'event_new' }
  | { name: 'event_edit'; eventId: string }
  | { name: 'guests' }
  | { name: 'guest_new' }
  | { name: 'studio' }
  | { name: 'plans' }
  | { name: 'invite'; code: string }
  | { name: 'lab'; design?: string }
  | { name: 'event'; eventId: string }
  | { name: 'door'; eventId?: string }
