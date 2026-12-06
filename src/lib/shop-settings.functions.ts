import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { settingsSchema } from "./shop-settings";

export const getShopSettings = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await db.from("shop_settings").select("whatsapp_number,reply_template").eq("id", true).single();
  if (error) throw new Error("No se pudo cargar el número de pedidos. Inténtalo de nuevo.");
  return data;
});

export const saveShopSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(data => settingsSchema.parse(data))
  .handler(async ({ data, context }) => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || !role.data) throw new Error("Solo el administrador puede cambiar estos datos.");
    const result = await context.supabase.from("shop_settings").update(data).eq("id", true).select("whatsapp_number,reply_template").single();
    if (result.error) throw new Error("No se pudo guardar la configuración. Inténtalo de nuevo.");
    return result.data;
  });
