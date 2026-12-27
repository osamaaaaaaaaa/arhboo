-- Align Supabase schema with Flutter Mobile App (MyEvents, GuestMangment, QrScaner) + Web Platform

-- 1. Profiles table (mirrors auth.users / public.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  email text,
  role text not null default 'host',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can manage own profile" on public.profiles;
create policy "Users can manage own profile"
  on public.profiles for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_name text;
  v_role text;
begin
  v_name := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(coalesce(new.email, ''), '@', 1));
  v_role := coalesce(new.raw_user_meta_data->>'role', 'host');

  insert into public.users (id, name, phone, email, role)
  values (new.id, v_name, new.phone, new.email, v_role)
  on conflict (id) do nothing;

  insert into public.profiles (id, full_name, phone, email, role)
  values (new.id, v_name, new.phone, new.email, v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- 2. Event Templates
create table if not exists public.event_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  background_image_url text,
  preview_image_url text,
  created_at timestamptz not null default now()
);

alter table public.event_templates enable row level security;

drop policy if exists "Public can read templates" on public.event_templates;
create policy "Public can read templates"
  on public.event_templates for select
  to anon, authenticated
  using (true);

-- 3. Extend events table for full Mobile + Web compatibility
alter table public.events
  add column if not exists owner_user_id uuid references auth.users(id) on delete cascade,
  add column if not exists starts_at timestamptz,
  add column if not exists event_type text default 'wedding',
  add column if not exists cover_image_url text,
  add column if not exists invitation_image_url text,
  add column if not exists location_name text,
  add column if not exists location_address text,
  add column if not exists invite_type text default 'interactive',
  add column if not exists template_id uuid references public.event_templates(id) on delete set null;

update public.events
set
  owner_user_id = coalesce(owner_user_id, user_id),
  starts_at = coalesce(starts_at, event_date),
  location_name = coalesce(location_name, location),
  cover_image_url = coalesce(cover_image_url, cover_image);

create or replace function public.sync_event_columns()
returns trigger
language plpgsql
as $$
begin
  new.user_id := coalesce(new.user_id, new.owner_user_id);
  new.owner_user_id := coalesce(new.owner_user_id, new.user_id);
  new.event_date := coalesce(new.event_date, new.starts_at, now());
  new.starts_at := coalesce(new.starts_at, new.event_date);
  new.location := coalesce(new.location, new.location_name, new.location_address, '');
  new.location_name := coalesce(new.location_name, new.location);
  new.cover_image := coalesce(new.cover_image, new.cover_image_url);
  new.cover_image_url := coalesce(new.cover_image_url, new.cover_image);
  return new;
end;
$$;

drop trigger if exists trg_sync_event_columns on public.events;
create trigger trg_sync_event_columns
  before insert or update on public.events
  for each row execute procedure public.sync_event_columns();

drop policy if exists "Hosts can manage own events" on public.events;
create policy "Hosts can manage own events"
  on public.events for all
  to authenticated
  using (auth.uid() = user_id or auth.uid() = owner_user_id)
  with check (auth.uid() = user_id or auth.uid() = owner_user_id);

-- 4. Contacts table (used by Flutter GuestMangment)
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  email text,
  notes text,
  tags text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.contacts enable row level security;

drop policy if exists "Hosts can manage own contacts" on public.contacts;
create policy "Hosts can manage own contacts"
  on public.contacts for all
  to authenticated
  using (auth.uid() = owner_user_id)
  with check (auth.uid() = owner_user_id);

-- 5. Unified event_guests table with auto-generated unique personal qr_code
create table if not exists public.event_guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  owner_user_id uuid references auth.users(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  full_name text not null,
  phone text not null,
  email text,
  guest_status text not null default 'pending',
  rsvp_status text not null default 'pending',
  companions_allowed integer not null default 0,
  companions_confirmed integer not null default 0,
  qr_code text not null unique default ('ARH-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  invitation_url text,
  is_checked_in boolean not null default false,
  checked_in_at timestamptz,
  tier text not null default 'friends',
  hospitality_note text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists event_guests_event_idx on public.event_guests (event_id, created_at desc);
create index if not exists event_guests_qr_idx on public.event_guests (qr_code);
create index if not exists event_guests_phone_idx on public.event_guests (phone);

alter table public.event_guests enable row level security;

drop policy if exists "Hosts can manage own event_guests" on public.event_guests;
create policy "Hosts can manage own event_guests"
  on public.event_guests for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_guests.event_id
        and (e.user_id = auth.uid() or e.owner_user_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_guests.event_id
        and (e.user_id = auth.uid() or e.owner_user_id = auth.uid())
    )
  );

drop policy if exists "Public can read personal invite" on public.event_guests;
create policy "Public can read personal invite"
  on public.event_guests for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_guests.event_id and e.status = 'published'
    )
  );

drop policy if exists "Guests can submit personal RSVP" on public.event_guests;
create policy "Guests can submit personal RSVP"
  on public.event_guests for update
  to anon, authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_guests.event_id and e.status = 'published'
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_guests.event_id and e.status = 'published'
    )
  );
