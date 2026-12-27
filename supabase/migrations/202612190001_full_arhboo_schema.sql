-- Complete unified Arhboo schema for Mobile App (Flutter) + Web Platform (React)

create extension if not exists pgcrypto;

-- 1. Enums for subscriptions
do $$
begin
  if not exists (select 1 from pg_type where typname = 'subscription_interval') then
    create type subscription_interval as enum ('monthly', 'yearly', 'one_time');
  end if;
  if not exists (select 1 from pg_type where typname = 'subscription_status') then
    create type subscription_status as enum ('trialing', 'active', 'past_due', 'canceled', 'expired');
  end if;
end $$;

-- 2. Public user profiles
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  phone text,
  email text,
  role text not null default 'host',
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

drop policy if exists "Users can read own profile" on public.users;
create policy "Users can read own profile"
  on public.users for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.users;
create policy "Users can update own profile"
  on public.users for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.users;
create policy "Users can insert own profile"
  on public.users for insert
  to authenticated
  with check (auth.uid() = id);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, name, phone, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1)),
    new.phone,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'host')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

-- 3. Events
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  event_date timestamptz not null,
  location text not null,
  status text not null default 'published',
  category text not null default 'wedding',
  cover_image text,
  map_url text,
  design_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists events_user_id_idx on public.events (user_id, created_at desc);

alter table public.events enable row level security;

drop policy if exists "Hosts can manage own events" on public.events;
create policy "Hosts can manage own events"
  on public.events for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Public can view published events" on public.events;
create policy "Public can view published events"
  on public.events for select
  to anon, authenticated
  using (status = 'published');

-- 4. Guests
create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  phone text not null,
  companions_count integer not null default 0,
  qr_code text not null unique,
  status text not null default 'pending',
  tier text not null default 'friends',
  hospitality_note text,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists guests_event_id_idx on public.guests (event_id, created_at desc);
create index if not exists guests_qr_code_idx on public.guests (qr_code);

alter table public.guests enable row level security;

drop policy if exists "Hosts can manage own event guests" on public.guests;
create policy "Hosts can manage own event guests"
  on public.guests for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = guests.event_id and e.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = guests.event_id and e.user_id = auth.uid()
    )
  );

drop policy if exists "Public can read guest invite by code" on public.guests;
create policy "Public can read guest invite by code"
  on public.guests for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = guests.event_id and e.status = 'published'
    )
  );

drop policy if exists "Guests can update own RSVP" on public.guests;
create policy "Guests can update own RSVP"
  on public.guests for update
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = guests.event_id and e.status = 'published'
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = guests.event_id and e.status = 'published'
    )
  );

-- 5. Event Wishes & Memory Wall
create table if not exists public.event_memories (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_name text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists event_memories_event_idx on public.event_memories (event_id, created_at desc);

alter table public.event_memories enable row level security;

drop policy if exists "Public can read memories of published events" on public.event_memories;
create policy "Public can read memories of published events"
  on public.event_memories for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_memories.event_id and e.status = 'published'
    )
  );

drop policy if exists "Public can post memories to published events" on public.event_memories;
create policy "Public can post memories to published events"
  on public.event_memories for insert
  to anon, authenticated
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_memories.event_id and e.status = 'published'
    )
  );

drop policy if exists "Hosts can delete memories of own events" on public.event_memories;
create policy "Hosts can delete memories of own events"
  on public.event_memories for delete
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_memories.event_id and e.user_id = auth.uid()
    )
  );

-- 6. Attendance Logs (Mobile Gatekeeper Scanner)
create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  guest_id uuid references public.guests(id) on delete cascade,
  scanned_by uuid references auth.users(id) on delete set null,
  qr_code text,
  status text not null default 'checked_in',
  scanned_at timestamptz not null default now()
);

alter table public.attendance_logs enable row level security;

drop policy if exists "Hosts can manage attendance logs" on public.attendance_logs;
create policy "Hosts can manage attendance logs"
  on public.attendance_logs for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = attendance_logs.event_id and e.user_id = auth.uid()
    )
    or scanned_by = auth.uid()
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = attendance_logs.event_id and e.user_id = auth.uid()
    )
    or scanned_by = auth.uid()
  );

-- 7. Subscription Plans & User Subscriptions
create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  price numeric(10, 2) not null default 0,
  currency text not null default 'SAR',
  interval subscription_interval not null default 'monthly',
  max_events integer,
  max_guests_per_event integer,
  max_assistants integer not null default 0,
  max_templates integer,
  can_use_custom_templates boolean not null default false,
  can_export_qr boolean not null default true,
  can_use_checkin boolean not null default false,
  can_remove_branding boolean not null default false,
  is_active boolean not null default true,
  metadata jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subscription_plans enable row level security;

drop policy if exists "Anyone can read active plans" on public.subscription_plans;
create policy "Anyone can read active plans"
  on public.subscription_plans for select
  to anon, authenticated
  using (is_active = true);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  status subscription_status not null default 'active',
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  canceled_at timestamptz,
  provider text not null default 'manual',
  auto_renew boolean not null default false,
  amount_paid numeric(10, 2) not null default 0,
  currency text not null default 'SAR',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_subscriptions enable row level security;

drop policy if exists "Users can manage own subscriptions" on public.user_subscriptions;
create policy "Users can manage own subscriptions"
  on public.user_subscriptions for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into public.subscription_plans (
  code, name, description, price, currency, interval,
  max_events, max_guests_per_event, max_assistants, max_templates,
  can_use_custom_templates, can_export_qr, can_use_checkin, can_remove_branding,
  metadata, sort_order
) values
  (
    'starter',
    'الباقة الفضية',
    'مناسبة للعائلات والمناسبات الخاصة الصغيرة.',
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
    '{"features":["إرسال الدعوات عبر واتساب والرسائل","تتبع حالة الوصول والقراءة للضيوف","إصدار بطاقات الدخول الذكية"]}'::jsonb,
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
    '{"popular":true,"features":["تأكيد حضور ذكي وبطاقات دخول في نفس الدعوة","إدارة حتى 3 مشرفين على البوابة","إحصائيات حضور مباشرة من تطبيق الجوال"]}'::jsonb,
    20
  ),
  (
    'business',
    'باقة الأعمال',
    'للمؤتمرات والفعاليات الكبرى والشركات المنظمة.',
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
    '{"features":["عدد غير محدود من المناسبات والضيوف","إزالة العلامة التجارية وتخصيص الهوية بالكامل","تقارير حضور تفصيلية وإدارة فرق تنظيم متعددة"]}'::jsonb,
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

-- 8. Storage bucket for event designs & covers
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-designs',
  'event-designs',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload own event designs" on storage.objects;
create policy "Users can upload own event designs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'event-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own event designs" on storage.objects;
create policy "Users can update own event designs"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'event-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'event-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Public can read event designs" on storage.objects;
create policy "Public can read event designs"
  on storage.objects for select
  using (bucket_id = 'event-designs');
