import { describe, expect, it } from "vitest";
import { settingsSchema, defaultReplyTemplate, personalizeReply } from "@/lib/shop-settings";
import { whatsapp, chatReply } from "@/lib/shop";

describe("WhatsApp settings", () => {
  it("normalizes an international number and rejects invalid destinations", () => {
    expect(settingsSchema.parse({ whatsapp_number: "+34 643-400-559", reply_template: defaultReplyTemplate }).whatsapp_number).toBe("34643400559");
    for (const number of ["", "0034643400559", "hola", "+12", "1234567890123456"]) {
      expect(settingsSchema.safeParse({ whatsapp_number: number, reply_template: defaultReplyTemplate }).success).toBe(false);
    }
  });
  it("substitutes customer and total without interpreting replacement characters", () => {
    expect(personalizeReply("Hola {nombre}: {total}. {nombre}", "Ana $&", "12,50 €")).toBe("Hola Ana $&: 12,50 €. Ana $&");
  });
  it("rejects empty, oversized or unknown template variables", () => {
    for (const reply_template of ["", "x".repeat(1601), "Hola {direccion}"]) {
      expect(settingsSchema.safeParse({ whatsapp_number: "34643400559", reply_template }).success).toBe(false);
    }
  });
  it("uses the configured destination for links and assistant handoff", () => {
    expect(new URL(whatsapp("Mi pedido", "34911222333")).pathname).toBe("/34911222333");
    expect(chatReply("contacto", "Abierto", [], [], "34911222333").enlace?.href).toContain("wa.me/34911222333?");
  });
});