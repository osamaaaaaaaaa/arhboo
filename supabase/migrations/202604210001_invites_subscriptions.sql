-- Run this after reviewing existing enum names in your Supabase project.
-- It keeps the modern tables in the provided schema and adds the pieces needed
-- for Twilio delivery tracking and subscription enforcement.

do $$
begin
  if not exists (select 1 from pg_type where typname = 'delivery_channel') then
    create type delivery_channel as enum ('whatsapp', 'sms', 'email');
  end if;
  if not exists (select 1 from pg_type where typname = 'delivery_status') then
    create type delivery_status as enum ('queued', 'sent', 'delivered', 'read', 'failed');
  end if;
  if not exists (select 1 from pg_type where typname = 'subscription_interval') then
    create type subscription_interval as enum ('monthly', 'yearly', 'one_time');
  end if;
  if not exists (select 1 from pg_type where typname = 'subscription_status') then
    create type subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
  end if;
end $$;

alter type delivery_channel add value if not exists 'whatsapp';
alter type delivery_channel add value if not exists 'sms';
alter type delivery_channel add value if not exists 'email';
alter type delivery_status add value if not exists 'queued';
alter type delivery_status add value if not exists 'sent';
alter type delivery_status add value if not exists 'delivered';
alter type delivery_status add value if not exists 'read';
alter type delivery_status add value if not exists 'failed';
alter type subscription_interval add value if not exists 'monthly';
alter type subscription_interval add value if not exists 'yearly';
alter type subscription_interval add value if not exists 'one_time';
alter type subscription_status add value if not exists 'trialing';
alter type subscription_status add value if not exists 'active';
alter type subscription_status add value if not exists 'past_due';
alter type subscription_status add value if not exists 'canceled';
alter type subscription_status add value if not exists 'expired';

alter table public.invite_delivery_logs
  add column if not exists provider text not null default 'twilio',
  add column if not exists webhook_received_at timestamp with time zone;

create index if not exists invite_delivery_logs_message_id_idx
  on public.invite_delivery_logs (external_message_id);

create index if not exists invite_delivery_logs_guest_created_idx
  on public.invite_delivery_logs (guest_id, created_at desc);

create index if not exists event_guests_event_phone_idx
  on public.event_guests (event_id, phone);

create index if not exists user_subscriptions_user_status_idx
  on public.user_subscriptions (user_id, status, created_at desc);

create unique index if not exists one_live_subscription_per_user_idx
  on public.user_subscriptions (user_id)
  where status in ('trialing', 'active');

insert into public.subscription_plans (
  code,
  name,
  description,
  price,
  currency,
  interval,
  max_events,
  max_guests_per_event,
  max_assistants,
  max_templates,
  can_use_custom_templates,
  can_export_qr,
  can_use_checkin,
  can_remove_branding,
  metadata,
  sort_order
) values
  (
    'starter',
    'الباقة الفضية',
    'مناسبة للعائلات والمناسبات الصغيرة.',
    99,
    'SAR',
    'monthly',
    3,
    80,
    0,
    3,
    false,
    true,
    false,
    false,
    '{"features":["إرسال دعوات واتساب عبر Twilio","تسجيل محاولات الإرسال وحالات التسليم"]}'::jsonb,
    10
  ),
  (
    'pro',
    'الباقة الذهبية',
    'الأكثر مناسبة لحفلات الزواج والتخرج والفعاليات المتوسطة.',
    249,
    'SAR',
    'monthly',
    15,
    500,
    3,
    20,
    true,
    true,
    true,
    false,
    '{"popular":true,"features":["RSVP و QR في نفس الدعوة","إدارة مساعدين للمناسبة","إحصائيات حضور مباشرة"]}'::jsonb,
    20
  ),
  (
    'business',
    'باقة الأعمال',
    'للمؤتمرات والفعاليات الكبيرة والفرق المنظمة.',
    599,
    'SAR',
    'monthly',
    null,
    null,
    10,
    null,
    true,
    true,
    true,
    true,
    '{"features":["إزالة العلامة التجارية","تخصيص كامل للرسائل والقوالب","جاهزة للتقارير والتصدير"]}'::jsonb,
    30
  )
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  price = excluded.price,
  currency = excluded.currency,
  interval = excluded.interval,
  max_events = excluded.max_events,
  max_guests_per_event = excluded.max_guests_per_event,
  max_assistants = excluded.max_assistants,
  max_templates = excluded.max_templates,
  can_use_custom_templates = excluded.can_use_custom_templates,
  can_export_qr = excluded.can_export_qr,
  can_use_checkin = excluded.can_use_checkin,
  can_remove_branding = excluded.can_remove_branding,
  metadata = excluded.metadata,
  sort_order = excluded.sort_order,
  updated_at = now();

create or replace function public.user_current_plan(p_user_id uuid)
returns table (
  subscription_id uuid,
  plan_id uuid,
  plan_code text,
  plan_name text,
  status subscription_status,
  ends_at timestamp with time zone,
  max_events integer,
  max_guests_per_event integer,
  max_assistants integer,
  max_templates integer,
  can_use_custom_templates boolean,
  can_export_qr boolean,
  can_use_checkin boolean,
  can_remove_branding boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    us.id,
    sp.id,
    sp.code,
    sp.name,
    us.status,
    us.ends_at,
    sp.max_events,
    sp.max_guests_per_event,
    sp.max_assistants,
    sp.max_templates,
    sp.can_use_custom_templates,
    sp.can_export_qr,
    sp.can_use_checkin,
    sp.can_remove_branding
  from public.user_subscriptions us
  join public.subscription_plans sp on sp.id = us.plan_id
  where us.user_id = p_user_id
    and us.status in ('trialing', 'active')
    and (us.ends_at is null or us.ends_at > now())
  order by us.created_at desc
  limit 1;
$$;

alter table public.subscription_plans enable row level security;
alter table public.user_subscriptions enable row level security;
alter table public.invite_delivery_logs enable row level security;

drop policy if exists "Public can read active plans" on public.subscription_plans;
create policy "Public can read active plans"
on public.subscription_plans
for select
using (is_active = true);

drop policy if exists "Users can read own subscriptions" on public.user_subscriptions;
create policy "Users can read own subscriptions"
on public.user_subscriptions
for select
using (auth.uid() = user_id);

drop policy if exists "Users can create own manual subscriptions" on public.user_subscriptions;
create policy "Users can create own manual subscriptions"
on public.user_subscriptions
for insert
with check (auth.uid() = user_id and provider = 'manual');

drop policy if exists "Users can cancel own subscriptions" on public.user_subscriptions;
create policy "Users can cancel own subscriptions"
on public.user_subscriptions
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Owners can read invitation logs" on public.invite_delivery_logs;
create policy "Owners can read invitation logs"
on public.invite_delivery_logs
for select
using (
  exists (
    select 1
    from public.events e
    where e.id = invite_delivery_logs.event_id
      and e.owner_user_id = auth.uid()
  )
);
