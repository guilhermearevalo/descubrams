CREATE TABLE public.reservation_whatsapp_deliveries (
 message_id uuid PRIMARY KEY REFERENCES public.reservation_messages(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending',
 attempts integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.reservation_whatsapp_deliveries TO service_role;
ALTER TABLE public.reservation_whatsapp_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages WhatsApp deliveries" ON public.reservation_whatsapp_deliveries FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE TABLE public.guata_channel_rate_limits (
 bucket_key text PRIMARY KEY,
 request_count integer NOT NULL DEFAULT 1,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.guata_channel_rate_limits TO service_role;
ALTER TABLE public.guata_channel_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages chat rate limits" ON public.guata_channel_rate_limits FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.touch_guata_internal_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER touch_reservation_whatsapp_deliveries BEFORE UPDATE ON public.reservation_whatsapp_deliveries FOR EACH ROW EXECUTE FUNCTION public.touch_guata_internal_updated_at();
CREATE TRIGGER touch_guata_channel_rate_limits BEFORE UPDATE ON public.guata_channel_rate_limits FOR EACH ROW EXECUTE FUNCTION public.touch_guata_internal_updated_at();
CREATE OR REPLACE FUNCTION public.allow_guata_channel_request(p_key text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
 INSERT INTO public.guata_channel_rate_limits(bucket_key) VALUES (p_key)
 ON CONFLICT (bucket_key) DO UPDATE SET request_count = CASE WHEN guata_channel_rate_limits.updated_at < now() - interval '1 minute' THEN 1 ELSE guata_channel_rate_limits.request_count + 1 END
 RETURNING request_count INTO n;
 RETURN n <= 12;
END; $$;
REVOKE ALL ON FUNCTION public.allow_guata_channel_request(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.allow_guata_channel_request(text) TO service_role;