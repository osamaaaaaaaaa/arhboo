-- Phase 1: close guest data, real invite tokens, honest RSVP
begin;

alter table public.event_guests add column if not exists invite_token text;

update public.event_guests
   set invite_token = rtrim(translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_'), '=')
 where invite_token is null;

alter table public.event_guests
  alter column invite_token set default rtrim(translate(encode(gen_random_bytes(24), 'base64'), '+/', '-_'), '=');

alter table public.event_guests alter column invite_token set not null;

create unique index if not exists event_guests_invite_token_uniq
  on public.event_guests (invite_token);

drop policy if exists "Public can read personal invite" on public.event_guests;
drop policy if exists "Guests can submit personal RSVP" on public.event_guests;
drop policy if exists "Public can read guest invite by code" on public.guests;
drop policy if exists "Guests can update own RSVP" on public.guests;
drop policy if exists "Public can insert and read rsvp logs" on public.guest_rsvp_logs;

revoke all on table public.event_guests from anon;
revoke all on table public.guests from anon;
revoke all on table public.guest_rsvp_logs from anon;

create or replace function public.get_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  g public.event_guests;
  e public.events;
  mem jsonb;
begin
  if p_token is null or length(btrim(p_token)) < 6 then
    return null;
  end if;

  select * into g
    from public.event_guests
   where invite_token = btrim(p_token)
      or qr_code = upper(btrim(p_token))
   limit 1;

  if g.id is null then
    return null;
  end if;

  select * into e from public.events where id = g.event_id;

  if e.id is null or coalesce(e.status, '') <> 'published' then
    return null;
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'id', m.id,
               'guest_name', m.guest_name,
               'message', m.message,
               'created_at', m.created_at
             ) order by m.created_at desc
           ),
           '[]'::jsonb
         )
    into mem
    from public.event_memories m
   where m.event_id = e.id;

  return jsonb_build_object(
    'guest', jsonb_build_object(
      'id', g.id,
      'name', g.full_name,
      'status', g.rsvp_status,
      'companions_allowed', g.companions_allowed,
      'companions_confirmed', g.companions_confirmed,
      'hospitality_note', g.hospitality_note,
      'qr_code', g.qr_code,
      'invite_token', g.invite_token,
      'tier', g.tier,
      'checked_in', g.is_checked_in
    ),
    'event', jsonb_build_object(
      'id', e.id,
      'title', e.title,
      'description', e.description,
      'event_date', e.event_date,
      'location', e.location,
      'map_url', e.map_url,
      'cover_image', e.cover_image,
      'design_config', e.design_config,
      'category', e.category
    ),
    'memories', mem
  );
end;
$fn$;

create or replace function public.submit_rsvp(
  p_token text,
  p_status text,
  p_companions integer default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  g public.event_guests;
  e public.events;
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_companions integer;
begin
  if v_status not in ('confirmed', 'declined') then
    return jsonb_build_object('ok', false, 'error', 'invalid_status');
  end if;

  select * into g
    from public.event_guests
   where invite_token = btrim(coalesce(p_token, ''))
      or qr_code = upper(btrim(coalesce(p_token, '')))
   limit 1;

  if g.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into e from public.events where id = g.event_id;
  if e.id is null or coalesce(e.status, '') <> 'published' then
    return jsonb_build_object('ok', false, 'error', 'event_not_open');
  end if;

  v_companions := greatest(0, least(coalesce(p_companions, g.companions_confirmed), greatest(g.companions_allowed, 0)));

  update public.event_guests
     set rsvp_status = v_status,
         guest_status = v_status,
         companions_confirmed = case when v_status = 'confirmed' then v_companions else 0 end,
         hospitality_note = coalesce(nullif(btrim(coalesce(p_note, '')), ''), hospitality_note),
         updated_at = now()
   where id = g.id
     and invite_token = g.invite_token;

  insert into public.guest_rsvp_logs (guest_id, event_id, old_status, new_status, companions_confirmed)
  values (g.id, g.event_id, g.rsvp_status, v_status,
          case when v_status = 'confirmed' then v_companions else 0 end);

  return jsonb_build_object(
    'ok', true,
    'status', v_status,
    'companions_confirmed', case when v_status = 'confirmed' then v_companions else 0 end,
    'updated_at', now()
  );
end;
$fn$;

revoke all on function public.get_invite(text) from public;
revoke all on function public.submit_rsvp(text, text, integer, text) from public;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function public.submit_rsvp(text, text, integer, text) to anon, authenticated;

commit;
