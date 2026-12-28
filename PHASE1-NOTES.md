# Arhboo phase 1 — what changed (28 Dec 2026)

Deployed: https://arhboo.web.app (Firebase project `arhboo`)
Backend: Supabase project `wukcqkjucrfngdjpvjsv` (org BitBay)

## 1. Guest data closed
- `supabase/migrations/202612280001_secure_invite_tokens.sql`
- Dropped the wide anon policies on `event_guests`, `guests`, `guest_rsvp_logs` and revoked all anon table privileges.
- anon now reaches guests only through two SECURITY DEFINER RPCs.

## 2. Real tokens
- `event_guests.invite_token` (32-char base64url, unique index, DB default).
- New links are `/i/<invite_token>`; `get_invite` and `submit_rsvp` still accept the old `ARH-XXXXXX` codes so already-sent links keep working.
- Guest name stays out of the URL; it is rendered from the record.

## 3. Per-invite Open Graph
- `supabase/functions/invite-og/index.ts` (edge function, JWT verification OFF) renders the OG document.
- `firebase.json` redirects `/i/:token` → the function; the document then forwards people to the canonical `/invite/<token>` route.
- Static `index.html` carries site-wide default tags.
- Known platform limit: supabase.co serves anything HTML-shaped as `text/plain` (checked on the functions gateway and on Storage). The charset is therefore declared in the document (UTF-8 BOM + `<meta charset>`), not in the header. A real `text/html; charset=utf-8` header needs a host that serves HTML as HTML: Cloud Functions/Cloud Run on Blaze, or a small worker on a free host.

## 4. RSVP that does not lie
- `src/pages/GuestInvitePage.tsx` calls `submit_rsvp`, awaits it, shows the real result or an error, and the stored answer is shown when the guest comes back.

## Deploy
    cd arhboo-web && npm run build
    firebase deploy --only hosting --project arhboo
Edge function: redeploy from the Supabase dashboard (Edge Functions → invite-og) or the CLI.
