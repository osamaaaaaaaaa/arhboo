import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

serve(async (req) => {
  try {
    const form = await req.formData();
    const messageSid = stringValue(form.get('MessageSid')) || stringValue(form.get('SmsSid'));
    const status = stringValue(form.get('MessageStatus')) || stringValue(form.get('SmsStatus'));

    if (!messageSid || !status) {
      return xml('ignored');
    }

    const admin = createClient(
      mustGetEnv('SUPABASE_URL'),
      mustGetEnv('SUPABASE_SERVICE_ROLE_KEY'),
    );

    const mappedStatus = mapTwilioStatus(status);
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = {
      status: mappedStatus,
      updated_at: now,
      metadata: {
        provider: 'twilio',
        webhook_status: status,
        error_code: stringValue(form.get('ErrorCode')),
        error_message: stringValue(form.get('ErrorMessage')),
      },
    };

    if (mappedStatus === 'delivered') patch.delivered_at = now;
    if (mappedStatus === 'read') patch.read_at = now;
    if (mappedStatus === 'failed') {
      patch.error_message =
        stringValue(form.get('ErrorMessage')) || stringValue(form.get('ErrorCode'));
    }

    const { data } = await admin
      .from('invite_delivery_logs')
      .update(patch)
      .eq('external_message_id', messageSid)
      .select('guest_id, delivered_at, read_at')
      .maybeSingle();

    if (data?.guest_id && mappedStatus === 'delivered') {
      await admin
        .from('event_guests')
        .update({ delivered_at: now, updated_at: now })
        .eq('id', data.guest_id);
    }

    if (data?.guest_id && mappedStatus === 'read') {
      await admin
        .from('event_guests')
        .update({ opened_at: now, updated_at: now })
        .eq('id', data.guest_id);
    }

    return xml('ok');
  } catch (error) {
    return new Response(error instanceof Error ? error.message : String(error), { status: 500 });
  }
});

function mustGetEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function stringValue(value: FormDataEntryValue | null): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function mapTwilioStatus(status: string): string {
  switch (status) {
    case 'queued':
    case 'accepted':
    case 'scheduled':
      return 'queued';
    case 'sent':
    case 'sending':
      return 'sent';
    case 'delivered':
      return 'delivered';
    case 'read':
      return 'read';
    case 'failed':
    case 'undelivered':
    case 'canceled':
      return 'failed';
    default:
      return 'sent';
  }
}

function xml(message: string): Response {
  return new Response(`<Response><Message>${message}</Message></Response>`, {
    headers: { 'Content-Type': 'text/xml' },
  });
}
