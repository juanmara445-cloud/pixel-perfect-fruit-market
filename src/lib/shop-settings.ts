import { z } from "zod";
import { business } from "./shop";

export const defaultReplyTemplate = "Hola {nombre}, hemos recibido tu pedido por un total aproximado de {total}. Te confirmaremos disponibilidad y hora por aquí. Gracias";
export const settingsSchema = z.object({
  whatsapp_number: z.string().trim().transform(n => n.replace(/[\s()+-]/g, "")).pipe(z.string().regex(/^[1-9]\d{7,14}$/, "Escribe el número con prefijo de país, por ejemplo +34 643 400 559.")),
  reply_template: z.string().trim().min(1, "Escribe una respuesta.").max(1600, "La respuesta puede tener como máximo 1600 caracteres.").refine(t => !/\{(?!nombre\}|total\})[^}]*\}/.test(t), "Solo puedes usar {nombre} y {total}."),
});
export type ShopSettings = z.infer<typeof settingsSchema>;
export const defaultSettings: ShopSettings = { whatsapp_number: business.prefijoWhatsApp + business.telefono, reply_template: defaultReplyTemplate };
export function personalizeReply(template: string, nombre: string, total: string) {
  return template.replace(/\{(nombre|total)\}/g, (_, key: string) => key === "nombre" ? nombre : total);
}
