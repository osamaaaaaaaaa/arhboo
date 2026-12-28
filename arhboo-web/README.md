# أرحبوا — Arhboo

Arabic wedding and event invitations: a guest-facing invitation, an RSVP, a door pass,
and a host dashboard for events, guests and check-in.

Live: https://arhboo.web.app

## What is in here

- `arhboo-web/` — the web app (Vite, React 19, TypeScript, Tailwind 4).
  - `src/pages/GuestInvitePage.tsx` — the guest invitation, RSVP and pass.
  - `src/templates/` — the invitation template library: six typographic directions plus
    the custom-design path, each with its own layout, type and copy.
  - `src/pages/ledger/` — the host dashboard in the «المحضر» direction
    (overview, events, single event, guests, bulk add, door check-in, templates).
  - `src/lib/backend.ts` — Supabase client; URL and anon key come from env with a
    built-in fallback.
- `lib/`, `android/`, `ios/` — the Flutter shell.

## Run it

```bash
cd arhboo-web
npm install
npm run dev
```

## Build and deploy

```bash
cd arhboo-web
npm run build
firebase deploy --only hosting --project arhboo
```

## Configuration

Copy `arhboo-web/.env.example` to `.env.local`. `.env*` and `.firebase/` are gitignored.
No service keys belong in this repository; the Supabase anon key is a public client key
and is protected by row-level security.
