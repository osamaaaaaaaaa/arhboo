// Serves the Open Graph document for one invitation link.
// arhboo.web.app/i/<token> redirects here; crawlers read the tags, people are
// forwarded to the app.
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const APP_URL = Deno.env.get('PUBLIC_APP_URL') ?? 'https://arhboo.web.app';
const FALLBACK_IMAGE = `${APP_URL}/images/hero-ballroom.jpg`;

// Only link-preview fetchers get the meta document. Everyone else is sent
// straight to the app: supabase.co serves HTML as text/plain, so a person who
// landed here would see raw source.
const CRAWLER_UA =
  /(whatsapp|facebookexternalhit|facebookbot|facebot|telegrambot|slackbot|twitterbot|xbot|linkedinbot|discordbot|skypeuripreview|pinterest|embedly|iframely|redditbot|applebot|googlebot|bingbot|duckduckbot|yandex|baiduspider)/i;

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatWhen(iso: string | null | undefined): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Riyadh',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const token = (url.searchParams.get('t') ?? '').trim();

  // Canonical invite route. The /i/<token> link is only the preview entry point.
  const appLink = `${APP_URL}/invite/${encodeURIComponent(token)}`;

  const userAgent = req.headers.get('user-agent') ?? '';
  if (!CRAWLER_UA.test(userAgent)) {
    return new Response(null, {
      status: 302,
      headers: { Location: appLink, 'Cache-Control': 'no-store' },
    });
  }

  let title = 'أرحبوا — منصة الدعوات الذكية';
  let description = 'دعوة إلكترونية فاخرة، رابط شخصي لكل ضيف، وتأكيد حضور في لحظة.';
  let image = FALLBACK_IMAGE;

  if (token) {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_invite`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SERVICE_KEY,
          Authorization: `Bearer ${SERVICE_KEY}`,
        },
        body: JSON.stringify({ p_token: token }),
      });

      if (res.ok) {
        const data = await res.json();
        const event = data?.event;
        if (event) {
          const guestName: string = data?.guest?.name ?? '';
          const parts = [
            formatWhen(event.event_date),
            event.location,
            guestName ? `دعوة كريمة موجهة إلى ${guestName}` : '',
          ].filter(Boolean);
          title = event.title;
          description = parts.join(' · ');
          if (event.cover_image) image = event.cover_image;
        }
      }
    } catch {
      // fall through with the generic tags
    }
  }

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="أرحبوا" />
<meta property="og:locale" content="ar_SA" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(image)}" />
<meta property="og:url" content="${esc(`${APP_URL}/i/${token}`)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(image)}" />
<link rel="icon" type="image/png" href="${APP_URL}/logo.png" />
<meta http-equiv="refresh" content="0; url=${esc(appLink)}" />
<style>
  html,body{margin:0;height:100%;background:#09090B;color:#F2CA74;font-family:system-ui,sans-serif}
  .w{display:flex;height:100%;align-items:center;justify-content:center;font-size:14px}
</style>
</head>
<body>
<div class="w">جاري فتح الدعوة…</div>
<script>location.replace(${JSON.stringify(appLink)});</script>
</body>
</html>`;

  // Note: supabase.co serves everything HTML-shaped as text/plain (verified on
  // both the functions gateway and storage), so the charset cannot be carried
  // in the header there. It is stated in the document itself, and a UTF-8 BOM
  // is prefixed because parsers check that before any other signal.
  const headers = new Headers();
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=300');
  headers.set('X-Content-Type-Options', 'nosniff');

  const body = new TextEncoder().encode(`\uFEFF${html}`);

  return new Response(body, {
    status: 200,
    headers,
  });
});
