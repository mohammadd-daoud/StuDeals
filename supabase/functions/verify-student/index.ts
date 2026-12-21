// Supabase Edge Function: verify-student
// ---------------------------------------------------------------------------
// Server-side bridge to the SheerID student-verification API. The SheerID
// secret key NEVER reaches the client — it lives here as a Supabase secret:
//   supabase secrets set SHEERID_API_KEY=sk_live_xxx
//
// Flow:
//   1. Authenticate the caller from their JWT (anon client + Authorization).
//   2. Call SheerID with the collected person/organization details.
//   3. Map SheerID's result to our verification_status and persist a row with
//      the service-role client (RLS-bypassing), which fires the DB trigger that
//      updates profiles.verification_status and notifies the user.
//
// Deploy:  supabase functions deploy verify-student
// ---------------------------------------------------------------------------
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SHEERID_BASE = Deno.env.get('SHEERID_BASE_URL') ?? 'https://services.sheerid.com';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface VerifyRequest {
  programId: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
  organizationId: string;
  organizationName: string;
}

type VerificationStatus = 'pending' | 'approved' | 'rejected';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/**
 * Map SheerID's `currentStep` to our status. SheerID programs differ; tune the
 * mapping to your specific program if needed.
 */
function mapSheerIdStep(step: string): VerificationStatus {
  switch (step) {
    case 'success':
      return 'approved';
    case 'error':
    case 'rejected':
    case 'identityRequired':
      return 'rejected';
    default:
      // collectStudentPersonalInfo, docUpload, pending, etc.
      return 'pending';
  }
}

async function callSheerId(
  apiKey: string,
  payload: VerifyRequest,
): Promise<{ status: VerificationStatus; externalId: string }> {
  const response = await fetch(`${SHEERID_BASE}/rest/v2/verification`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      programId: payload.programId,
      person: {
        firstName: payload.firstName,
        lastName: payload.lastName,
        email: payload.email,
        birthDate: payload.birthDate,
      },
      organization: { id: payload.organizationId, name: payload.organizationName },
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.errorIds?.join(', ') || `SheerID error (${response.status})`);
  }
  return {
    status: mapSheerIdStep(String(data.currentStep ?? 'pending')),
    externalId: String(data.verificationId ?? data.id ?? crypto.randomUUID()),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const sheerIdKey = Deno.env.get('SHEERID_API_KEY');

  if (!supabaseUrl || !serviceRoleKey || !anonKey) {
    return json({ error: 'Function is not configured.' }, 500);
  }

  // 1. Authenticate the caller.
  const authHeader = req.headers.get('Authorization') ?? '';
  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: userError,
  } = await authClient.auth.getUser();
  if (userError || !user) {
    return json({ error: 'Unauthorized' }, 401);
  }

  let body: VerifyRequest;
  try {
    body = (await req.json()) as VerifyRequest;
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);

  // 2. Call SheerID (or fall back to pending when the key is absent so the
  //    document-review path can still record an attempt).
  let status: VerificationStatus = 'pending';
  let externalId = crypto.randomUUID();
  try {
    if (sheerIdKey) {
      const result = await callSheerId(sheerIdKey, body);
      status = result.status;
      externalId = result.externalId;
    }
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Verification failed' }, 502);
  }

  // 3. Persist the verification row (trigger updates profile + notifies).
  const { data: verification, error: insertError } = await admin
    .from('student_verifications')
    .insert({
      user_id: user.id,
      provider: 'sheerid',
      external_id: externalId,
      status,
    })
    .select('*')
    .single();

  if (insertError || !verification) {
    return json({ error: insertError?.message ?? 'Could not store verification' }, 500);
  }

  return json({ verification });
});
