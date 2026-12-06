CREATE TABLE public.shop_settings (
 id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
 whatsapp_number text NOT NULL CHECK (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
 reply_template text NOT NULL CHECK (length(reply_template) BETWEEN 1 AND 1600)
);
GRANT SELECT ON public.shop_settings TO anon, authenticated;
GRANT UPDATE ON public.shop_settings TO authenticated;
GRANT ALL ON public.shop_settings TO service_role;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads shop settings" ON public.shop_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins update shop settings" ON public.shop_settings FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.shop_settings (id, whatsapp_number, reply_template) VALUES (true, '34643400559', 'Hola {nombre}, hemos recibido tu pedido por un total aproximado de {total}. Te confirmaremos disponibilidad y hora por aquí. Gracias');