import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getShopSettings, saveShopSettings } from "./shop-settings.functions";
import { personalizeReply, settingsSchema } from "./shop-settings";

export function WhatsAppSettingsPanel() {
  const { data } = useSuspenseQuery({ queryKey: ["shop-settings"], queryFn: () => getShopSettings() });
  return <SettingsEditor initial={data} />;
}
function SettingsEditor({ initial }: { initial: { whatsapp_number: string; reply_template: string } }) {
  const [number, setNumber] = useState(initial.whatsapp_number);
  const [template, setTemplate] = useState(initial.reply_template);
  const [validation, setValidation] = useState("");
  const qc = useQueryClient();
  const save = useServerFn(saveShopSettings);
  const mutation = useMutation({ mutationFn: save, onSuccess: result => { qc.setQueryData(["shop-settings"], result); } });
  return <section className="rounded-2xl border border-border bg-card p-5 space-y-4">
    <h2 className="font-display text-2xl">WhatsApp y pedidos</h2>
    <p>El número guardado se usará en todos los botones de WhatsApp de la tienda.</p>
    <label className="block">Número de WhatsApp con prefijo de país
      <input className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" type="tel" value={number} onChange={e => { setNumber(e.target.value); mutation.reset(); }} placeholder="+34 643 400 559" />
    </label>
    <p role="status">WhatsApp Business no conectado. Los pedidos siguen abriendo WhatsApp; todavía no se envían respuestas automáticas.</p>
    <label className="flex items-center gap-2"><input type="checkbox" disabled checked={false} />Activar respuestas automáticas (pendiente de conexión)</label>
    <label className="block">Respuesta personalizada
      <textarea className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2" rows={4} maxLength={1600} value={template} onChange={e => { setTemplate(e.target.value); mutation.reset(); }} />
    </label>
    <p className="text-sm">Puedes usar {"{nombre}"} y {"{total}"}. El texto queda guardado para cuando conectes WhatsApp Business.</p>
    <div className="rounded-lg border border-border p-3"><p className="font-semibold">Ejemplo de respuesta</p><p className="whitespace-pre-wrap">{personalizeReply(template, "María", "12,50 €")}</p></div>
    {(validation || mutation.error) && <p role="alert" className="text-destructive">{validation || mutation.error?.message}</p>}
    {mutation.isSuccess && <p role="status">Configuración guardada. El envío automático sigue pendiente de conexión.</p>}
    <button className="btn" disabled={mutation.isPending} onClick={() => {
      const parsed = settingsSchema.safeParse({ whatsapp_number: number, reply_template: template });
      if (!parsed.success) { setValidation(parsed.error.issues[0]?.message ?? "Revisa los datos."); return; }
      setValidation(""); mutation.mutate({ data: parsed.data });
    }}>{mutation.isPending ? "Guardando…" : "Guardar WhatsApp"}</button>
  </section>;
}
