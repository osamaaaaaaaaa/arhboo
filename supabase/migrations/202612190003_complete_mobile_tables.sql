-- Complete missing Flutter mobile app tables, columns, named FKs, and RPCs

-- 1. Ensure profiles has avatar_url
alter table public.profiles
  add column if not exists avatar_url text;

-- 2. Ensure event_guests has notes and named FK event_guests_event_id_fkey
alter table public.event_guests
  add column if not exists notes text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'event_guests_event_id_fkey'
  ) then
    alter table public.event_guests
      add constraint event_guests_event_id_fkey
      foreign key (event_id) references public.events(id) on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'events_template_id_fkey'
  ) then
    alter table public.events
      add constraint events_template_id_fkey
      foreign key (template_id) references public.event_templates(id) on delete set null;
  end if;
end $$;

-- 3. owner_assistants with named FK owner_assistants_assistant_user_id_fkey
create table if not exists public.owner_assistants (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  assistant_user_id uuid not null,
  status text not null default 'pending',
  notes text,
  created_at timestamptz not null default now(),
  constraint owner_assistants_assistant_user_id_fkey
    foreign key (assistant_user_id) references public.profiles(id) on delete cascade
);

alter table public.owner_assistants enable row level security;

drop policy if exists "Owners and assistants can view" on public.owner_assistants;
create policy "Owners and assistants can view"
  on public.owner_assistants for all
  to authenticated
  using (auth.uid() = owner_user_id or auth.uid() = assistant_user_id)
  with check (auth.uid() = owner_user_id or auth.uid() = assistant_user_id);

-- 4. event_collaborators
create table if not exists public.event_collaborators (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  assistant_user_id uuid not null references public.profiles(id) on delete cascade,
  can_edit_event boolean not null default true,
  can_manage_guests boolean not null default true,
  can_send_invites boolean not null default true,
  can_check_in boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.event_collaborators enable row level security;

drop policy if exists "Owners and collaborators can view" on public.event_collaborators;
create policy "Owners and collaborators can view"
  on public.event_collaborators for all
  to authenticated
  using (auth.uid() = owner_user_id or auth.uid() = assistant_user_id)
  with check (auth.uid() = owner_user_id);

-- 5. guest_rsvp_logs
create table if not exists public.guest_rsvp_logs (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.event_guests(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  old_status text,
  new_status text not null,
  companions_confirmed integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.guest_rsvp_logs enable row level security;

drop policy if exists "Public can insert and read rsvp logs" on public.guest_rsvp_logs;
create policy "Public can insert and read rsvp logs"
  on public.guest_rsvp_logs for all
  to anon, authenticated
  using (true)
  with check (true);

-- 6. invitations & invite_delivery_logs
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  guest_id uuid not null references public.event_guests(id) on delete cascade,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.invitations enable row level security;

drop policy if exists "Hosts can manage invitations" on public.invitations;
create policy "Hosts can manage invitations"
  on public.invitations for all
  to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = invitations.event_id
        and (e.user_id = auth.uid() or e.owner_user_id = auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = invitations.event_id
        and (e.user_id = auth.uid() or e.owner_user_id = auth.uid())
    )
  );

create table if not exists public.invite_delivery_logs (
  id uuid primary key default gen_random_uuid(),
  guest_id uuid not null references public.event_guests(id) on delete cascade,
  external_message_id text,
  channel text not null default 'whatsapp',
  status text not null default 'queued',
  provider text not null default 'whatsapp_direct',
  webhook_received_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.invite_delivery_logs enable row level security;

drop policy if exists "Hosts can view delivery logs" on public.invite_delivery_logs;
create policy "Hosts can view delivery logs"
  on public.invite_delivery_logs for all
  to authenticated
  using (true)
  with check (true);

-- 7. user_current_plan RPC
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
security definer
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
  order by us.created_at desc
  limit 1;
$$;
