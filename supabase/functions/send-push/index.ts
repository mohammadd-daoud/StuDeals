// Supabase Edge Function: send-push
// ---------------------------------------------------------------------------
// Sends an Expo push notification to all of a user's registered devices.
//
// Intended trigger: a Supabase Database Webhook on INSERT into
// public.notifications (Dashboard -> Database -> Webhooks). The webhook posts
// `{ type, table, record }`; we read `record.user_id/title/body/data`. It can
// also be invoked directly with `{ userId, title, body, data }`.
//
// Deploy:  supabase functions deploy send-push
// Stale/invalid tokens reported by Expo are pruned from push_tokens.
// ---------------------------------------------------------------------------
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface NotificationRecord {
  user_id: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

interface DirectPayload {
  userId: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
}

interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  sound: 'default';
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) return json({ error: 'Not configured' }, 500);

  let payload: { record?: NotificationRecord } & Partial<DirectPayload>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  const userId = payload.record?.user_id ?? payload.userId;
  const title = payload.record?.title ?? payload.title;
  const body = payload.record?.body ?? payload.body ?? '';
  const data = payload.record?.data ?? payload.data ?? {};

  if (!userId || !title) return json({ error: 'Missing userId or title' }, 400);

  const admin = createClient(supabaseUrl, serviceRoleKey);

  const { data: tokens, error } = await admin
    .from('push_tokens')
    .select('token')
    .eq('user_id', userId);
  if (error) return json({ error: error.message }, 500);
  if (!tokens || tokens.length === 0) return json({ sent: 0 });

  const messages: ExpoMessage[] = tokens.map((row: { token: string }) => ({
    to: row.token,
    title,
    body,
    data,
    sound: 'default',
  }));

  const expoResponse = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  });
  const expoResult = await expoResponse.json().catch(() => ({}));

  // Prune tokens Expo reports as no longer registered.
  const tickets: Array<{ status?: string; details?: { error?: string } }> = expoResult?.data ?? [];
  const deadTokens: string[] = [];
  tickets.forEach((ticket, index) => {
    if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
      const dead = messages[index]?.to;
      if (dead) deadTokens.push(dead);
    }
  });
  if (deadTokens.length > 0) {
    await admin.from('push_tokens').delete().in('token', deadTokens);
  }

  return json({ sent: messages.length, pruned: deadTokens.length });
});
