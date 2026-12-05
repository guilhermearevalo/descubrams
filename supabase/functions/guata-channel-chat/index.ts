import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const schema = z.object({
  sessionId: z.string().min(1).max(100), message: z.string().trim().min(1).max(1500),
  pageContext: z.string().max(300),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(12000) })).max(20),
  lead: z.record(z.string(), z.unknown()).optional(),
});
const responseSchema = z.object({
  reply: z.string().min(1).max(12000), lead: z.record(z.string(), z.unknown()).optional(),
  stage: z.enum(['informacional', 'qualificando', 'pronto_para_cotacao']).optional(),
  whatsappCta: z.object({ url: z.string().url().refine(url => new URL(url).protocol === 'https:' && new URL(url).hostname === 'wa.me'), label: z.string().max(150) }).nullable().optional(),
});
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try {
    if (Number(req.headers.get('content-length') || 0) > 260000) return json({ error: 'payload_too_large' }, 413);
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'invalid_request' }, 400);
    const key = Deno.env.get('GUATA_CHANNEL_API_KEY');
    const channelUrl = (Deno.env.get('GUATA_CHANNEL_API_URL') || '').replace(/\/$/, '');
    const url = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!key || !channelUrl.startsWith('https://') || !url || !serviceKey) return json({ error: 'unavailable' }, 503);
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    // Public guest chat: validate authenticated callers when present; never require login for guests.
    const bearer = req.headers.get('authorization')?.replace(/^Bearer\s+/, '');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const tokenRole = (() => {
      try {
        const part = bearer?.split('.')[1];
        if (!part) return null;
        const jsonPayload = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
        return JSON.parse(jsonPayload).role ?? null;
      } catch {
        return null;
      }
    })();
    // Guests send the anon JWT. Accept that role even when the stored anon key string differs.
    if (bearer && bearer !== anonKey && tokenRole !== 'anon') {
      const { error } = await admin.auth.getUser(bearer);
      if (error) return json({ error: 'unauthorized' }, 401);
    }
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
    const rateKey = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    const { data: allowed, error: rateError } = await admin.rpc('allow_guata_channel_request', { p_key: rateKey });
    if (rateError) return json({ error: 'unavailable' }, 503);
    if (!allowed) return json({ error: 'rate_limit', reply: 'Aguarde um instante.' }, 429);
    const upstream = await fetch(`${channelUrl}/api/public/site-chat`, {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data), signal: AbortSignal.timeout(45000), redirect: 'error',
    });
    const data = await upstream.json().catch(() => null);
    const result = responseSchema.safeParse(data);
    if (data?.error === 'unavailable' && result.success) return json(result.data);
    if (!upstream.ok) return json({ error: 'channel_error' }, [400, 401, 429].includes(upstream.status) ? upstream.status : 502);
    if (!result.success) return json({ error: 'invalid_channel_response' }, 502);
    return json(result.data);
  } catch (error) {
    console.error('Guatá Channel request failed', error instanceof Error ? error.name : 'UnknownError');
    return json({ error: 'unavailable' }, 502);
  }
});
