import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
const bodySchema = z.object({ message_id: z.string().uuid() });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  let claimedMessage: string | null = null;
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const key = Deno.env.get('GUATA_CHANNEL_API_KEY');
  if (!url || !anon || !service || !key) return json({ error: 'unavailable' }, 503);
  const admin = createClient(url, service, { auth: { persistSession: false } });
  try {
    const auth = req.headers.get('authorization') || '';
    const { data: session, error: authError } = await admin.auth.getUser(auth.replace(/^Bearer /, ''));
    if (authError || !session.user) return json({ error: 'unauthorized' }, 401);
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: 'invalid_request' }, 400);
    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: message, error } = await caller.from('reservation_messages').select('*').eq('id', parsed.data.message_id).maybeSingle();
    if (error || !message || !['guest', 'partner'].includes(message.sender_type)) return json({ error: 'not_found' }, 404);
    const { data: reservation } = await caller.from('partner_reservations').select('id, partner_id, user_id, guest_name, reservation_code').eq('id', message.reservation_id).maybeSingle();
    if (!reservation) return json({ error: 'forbidden' }, 403);
    if (message.sender_type === 'guest') {
      if (reservation.user_id !== session.user.id || message.sender_id !== session.user.id) return json({ error: 'forbidden' }, 403);
    } else {
      const { data: owner, error: ownerError } = await caller.rpc('is_partner_owner', { p_partner_id: reservation.partner_id });
      if (ownerError || !owner || ![session.user.id, reservation.partner_id].includes(message.sender_id)) return json({ error: 'forbidden' }, 403);
    }
    if (Date.now() - new Date(message.created_at).getTime() > 10 * 60 * 1000) return json({ error: 'notification_expired' }, 400);
    const { data: partner } = await admin.from('institutional_partners').select('name, contact_phone').eq('id', reservation.partner_id).maybeSingle();
    const { data: profile } = reservation.user_id ? await admin.from('user_profiles').select('phone, full_name').eq('user_id', reservation.user_id).maybeSingle() : { data: null };
    const rawPhone = message.sender_type === 'partner' ? profile?.phone : partner?.contact_phone;
    let phone = String(rawPhone || '').replace(/\D/g, '');
    if (phone.length === 10 || phone.length === 11) phone = `55${phone}`;
    if (!/^55\d{10,11}$/.test(phone)) return json({ ok: false, skipped: 'no_notification_phone' });
    const { error: insertError } = await admin.from('reservation_whatsapp_deliveries').upsert({ message_id: message.id }, { onConflict: 'message_id', ignoreDuplicates: true });
    if (insertError) throw insertError;
    const { data: claimed, error: claimError } = await admin.from('reservation_whatsapp_deliveries').update({ status: 'sending' }).eq('message_id', message.id).in('status', ['pending', 'failed']).select('message_id').maybeSingle();
    if (claimError) throw claimError;
    if (!claimed) return json({ ok: true, duplicate: true });
    claimedMessage = message.id;
    const result = await fetch('https://guata-connect-hub.lovable.app/api/webhooks/reservation-notification', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': message.id },
      body: JSON.stringify({
        to_phone: phone,
        recipient_name: message.sender_type === 'partner' ? profile?.full_name || reservation.guest_name || 'Viajante' : partner?.name || 'Anfitrião',
        sender_name: message.sender_type === 'partner' ? partner?.name || 'Anfitrião' : reservation.guest_name || 'Viajante',
        sender_type: message.sender_type, reservation_code: reservation.reservation_code,
        message_preview: message.message.slice(0, 500),
        action_url: message.sender_type === 'partner' ? 'https://descubrams.com/descubrams/profile?tab=reservas' : 'https://descubrams.com/descubrams/partner/dashboard',
      }),
    });
    const receipt = await result.json().catch(() => null);
    if (!result.ok || receipt?.ok !== true) throw new Error('channel_delivery_failed');
    const { error: saveError } = await admin.from('reservation_whatsapp_deliveries').update({ status: 'sent' }).eq('message_id', message.id);
    if (saveError) throw saveError;
    return json({ ok: true });
  } catch (error) {
    if (claimedMessage) await admin.from('reservation_whatsapp_deliveries').update({ status: 'failed' }).eq('message_id', claimedMessage);
    console.error('Reservation notification failed', error instanceof Error ? error.name : 'UnknownError');
    return json({ error: 'delivery_failed' }, 502);
  }
});
