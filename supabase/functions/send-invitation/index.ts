import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

type InviteRequest = {
  event_id?: string;
  guest_id?: string;
  channel?: 'whatsapp' | 'sms';
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = mustGetEnv('SUPABASE_URL');
    const serviceRoleKey = mustGetEnv('SUPABASE_SERVICE_ROLE_KEY');
    const accountSid = mustGetEnv('TWILIO_ACCOUNT_SID');
    const authToken = mustGetEnv('TWILIO_AUTH_TOKEN');
    const messagingServiceSid = Deno.env.get('TWILIO_MESSAGING_SERVICE_SID');
    const fromNumber = Deno.env.get('TWILIO_FROM_NUMBER');
    const publicInviteBaseUrl = Deno.env.get('PUBLIC_INVITE_BASE_URL') ?? '';

    if (!messagingServiceSid && !fromNumber) {
      throw new Error('Configure TWILIO_MESSAGING_SERVICE_SID or TWILIO_FROM_NUMBER');
    }

    const body = (await req.json()) as InviteRequest;
    if (!body.event_id || !body.guest_id) {
      return json({ error: 'event_id and guest_id are required' }, 400);
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, serviceRoleKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: guest, error: guestError } = await admin
      .from('event_guests')
      .select('id, event_id, owner_user_id, full_name, phone, invitation_url, invite_token')
      .eq('id', body.guest_id)
      .eq('event_id', body.event_id)
      .single();

    if (guestError || !guest) {
      return json({ error: 'Guest not found' }, 404);
    }

    const { data: event, error: eventError } = await admin
      .from('events')
      .select('id, owner_user_id, title, starts_at, location_name, custom_message')
      .eq('id', body.event_id)
      .single();

    if (eventError || !event) {
      return json({ error: 'Event not found' }, 404);
    }

    const allowed = event.owner_user_id === userData.user.id ||
      await canAssistantSendInvites(admin, body.event_id, event.owner_user_id, userData.user.id);

    if (!allowed) {
      return json({ error: 'You do not have permission to send this invitation' }, 403);
    }

    const invitationUrl = guest.invitation_url ||
      buildInvitationUrl(publicInviteBaseUrl, guest.invite_token);
    const message = buildMessage({
      guestName: guest.full_name,
      eventTitle: event.title,
      startsAt: event.starts_at,
      locationName: event.location_name,
      customMessage: event.custom_message,
      invitationUrl,
    });

    const recipient = normalizeRecipient(guest.phone, body.channel ?? 'whatsapp');

    const { data: log, error: logError } = await admin
      .from('invite_delivery_logs')
      .insert({
        event_id: body.event_id,
        guest_id: body.guest_id,
        channel: body.channel ?? 'whatsapp',
        status: 'queued',
        recipient_phone: guest.phone,
        message_body: message,
        sent_by_user_id: userData.user.id,
        attempted_at: new Date().toISOString(),
        metadata: { provider: 'twilio', source: 'send-invitation' },
      })
      .select('id')
      .single();

    if (logError || !log) {
      throw new Error(logError?.message ?? 'Unable to create delivery log');
    }

    const twilioResponse = await sendWithTwilio({
      accountSid,
      authToken,
      messagingServiceSid,
      fromNumber,
      to: recipient,
      body: message,
      statusCallback: Deno.env.get('TWILIO_STATUS_CALLBACK_URL'),
    });

    const sentAt = new Date().toISOString();
    await admin
      .from('invite_delivery_logs')
      .update({
        status: twilioResponse.error ? 'failed' : 'sent',
        external_message_id: twilioResponse.sid,
        error_message: twilioResponse.error,
        attempted_at: sentAt,
        metadata: {
          provider: 'twilio',
          source: 'send-invitation',
          twilio_status: twilioResponse.status,
        },
        updated_at: sentAt,
      })
      .eq('id', log.id);

    if (twilioResponse.error) {
      return json({ error: twilioResponse.error, delivery_log_id: log.id }, 502);
    }

    await admin
      .from('event_guests')
      .update({
        invitation_url: invitationUrl,
        sent_at: sentAt,
        guest_status: 'invited',
        updated_at: sentAt,
      })
      .eq('id', body.guest_id);

    return json({
      ok: true,
      delivery_log_id: log.id,
      message_sid: twilioResponse.sid,
      invitation_url: invitationUrl,
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 500);
  }
});

function mustGetEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function buildInvitationUrl(baseUrl: string, token: string): string | null {
  if (!baseUrl || !token) return null;
  return `${baseUrl.replace(/\/$/, '')}/invite/${encodeURIComponent(token)}`;
}

function buildMessage(input: {
  guestName: string;
  eventTitle: string;
  startsAt?: string | null;
  locationName?: string | null;
  customMessage?: string | null;
  invitationUrl?: string | null;
}): string {
  const parts = [
    `مرحبا ${input.guestName}`,
    input.customMessage || `يشرفنا دعوتك لحضور ${input.eventTitle}`,
  ];

  if (input.startsAt) parts.push(`الموعد: ${new Date(input.startsAt).toLocaleString('ar-SA')}`);
  if (input.locationName) parts.push(`المكان: ${input.locationName}`);
  if (input.invitationUrl) parts.push(`رابط الدعوة: ${input.invitationUrl}`);

  return parts.join('\n');
}

function normalizeRecipient(phone: string, channel: 'whatsapp' | 'sms'): string {
  const clean = phone.replace(/[^\d+]/g, '');
  return channel === 'whatsapp' ? `whatsapp:${clean}` : clean;
}

async function canAssistantSendInvites(
  admin: ReturnType<typeof createClient>,
  eventId: string,
  ownerUserId: string,
  assistantUserId: string,
): Promise<boolean> {
  const { data } = await admin
    .from('event_collaborators')
    .select('id')
    .eq('event_id', eventId)
    .eq('owner_user_id', ownerUserId)
    .eq('assistant_user_id', assistantUserId)
    .eq('can_send_invites', true)
    .maybeSingle();

  return Boolean(data);
}

async function sendWithTwilio(input: {
  accountSid: string;
  authToken: string;
  messagingServiceSid?: string;
  fromNumber?: string;
  to: string;
  body: string;
  statusCallback?: string;
}): Promise<{ sid?: string; status?: string; error?: string }> {
  const params = new URLSearchParams({
    To: input.to,
    Body: input.body,
  });

  if (input.messagingServiceSid) {
    params.set('MessagingServiceSid', input.messagingServiceSid);
  } else if (input.fromNumber) {
    params.set('From', input.fromNumber);
  }

  if (input.statusCallback) {
    params.set('StatusCallback', input.statusCallback);
  }

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${input.accountSid}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${input.accountSid}:${input.authToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    },
  );

  const payload = await response.json();
  if (!response.ok) {
    return { error: payload.message ?? 'Twilio request failed', status: payload.status };
  }

  return { sid: payload.sid, status: payload.status };
}
