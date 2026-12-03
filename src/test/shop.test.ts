import { describe, expect, it } from "vitest";
import { business, cartFromSaved, cartToSaved, chatReply, defaultProducts, cartTotal, changeQuantity, matches, openingStatus, orderMessage, searchWords, validateOrder, whatsapp, type OrderForm } from "@/lib/shop";

const base: OrderForm = { nombre: "Ana", tipo: "Particular", empresa: "", cif: "", entrega: "Recoger en tienda", dir: "", pago: "Efectivo (al recoger o recibir)" };

describe("Shop rules", () => {
  it("changes quantities by half a kilo without going below zero", () => {
    expect(changeQuantity(0, 1)).toBe(0.5);
    expect(changeQuantity(0, -1)).toBe(0);
  });
  it("has the 16 uploaded products and totals by kilo", () => {
    expect(business.productos).toHaveLength(16);
    expect(cartTotal({ 0: 0.5, 1: 1 })).toBeCloseTo(3.1);
  });
  it("opens Mon–Sat 9–21 and Sunday 9–15", () => {
    expect(openingStatus(new Date(2026, 10, 28, 20, 59)).open).toBe(true);
    expect(openingStatus(new Date(2026, 10, 28, 21)).open).toBe(false);
    expect(openingStatus(new Date(2026, 10, 29, 15)).open).toBe(false);
  });
  it("search ignores accents and plurals", () => {
    expect(matches(searchWords("limon"), business.productos[8])).toBe(true);
    expect(matches(searchWords("citricos"), business.productos[0])).toBe(true);
    expect(matches(searchWords("piña"), business.productos[0])).toBe(false);
  });
  it("requires every cart field", () => {
    const v = validateOrder({ ...base, nombre: "", pago: "" });
    expect(v.error).toBe("Falta rellenar: Tu nombre, Forma de pago.");
  });
  it("requires company name, valid CIF and address when applicable", () => {
    expect(validateOrder({ ...base, tipo: "Empresa", empresa: "X", cif: "123" }).error).toBe("El CIF no parece válido (ejemplo: B12345678).");
    expect(validateOrder({ ...base, tipo: "Empresa", empresa: "X", cif: "b-1234567-8" }).error).toBe("");
    expect(validateOrder({ ...base, entrega: "Envío a domicilio" }).invalid).toEqual(["dir"]);
  });
  it("assistant answers hours, offers and product prices", () => {
    expect(chatReply("Horario", "Cerrado ahora").texto).toBe("Lunes a sábado: 9:00 a 21:00. Domingos: 9:00 a 15:00. Cerrado ahora.");
    expect(chatReply("Ofertas de hoy", "").texto).toContain("Fresas a 3,00 €/kg (antes 4,00 €/kg)");
    expect(chatReply("¿cuánto valen los limones?", "").texto).toBe("Limones: 2,50 €/kg. La disponibilidad del día la confirma el frutero.");
    expect(chatReply("xyz", "").enlace?.texto).toBe("Preguntar por WhatsApp");
  });
  it("remembers the cart and ignores bad saved quantities", () => {
    const saved = cartToSaved({ 0: 0.5, 2: 1, 3: 0 }, defaultProducts);
    expect(cartFromSaved(saved, defaultProducts)).toEqual({ 0: 0.5, 2: 1 });
    expect(cartFromSaved({ p0: 100, p1: -1, zz: 2 }, defaultProducts)).toEqual({});
  });
  it("builds the WhatsApp order message", () => {
    const m = orderMessage({ 0: 0.5 }, { ...base, pago: "Bizum (te enviamos la solicitud)", entrega: "Envío a domicilio", dir: "Calle 1" });
    expect(m).toContain("Naranjas de mesa: 0,5 kg");
    expect(m).toContain("Dirección: Calle 1");
    expect(m).toContain("solicitud de Bizum");
    expect(m.endsWith("hora de entrega?")).toBe(true);
    expect(new URL(whatsapp(m)).pathname).toBe("/34643400559");
  });
});

import { landingFor, newPasswordError } from "@/lib/roles";

describe("a dónde va cada cuenta al iniciar sesión", () => {
  it("el administrador va a su panel", () => {
    expect(landingFor({ email: "dueno@ejemplo.com", admin: true })).toBe("/admin");
  });
  it("el cliente solo ve la tienda", () => {
    expect(landingFor({ email: "cliente@ejemplo.com", admin: false })).toBe("/");
    expect(landingFor(null)).toBe("/");
  });
});

describe("contraseña nueva", () => {
  it("exige al menos 6 caracteres", () => {
    expect(newPasswordError("12345", "12345")).toBe("La contraseña debe tener al menos 6 caracteres.");
  });
  it("exige escribirla igual las dos veces", () => {
    expect(newPasswordError("fruta123", "fruta124")).toBe("Las dos contraseñas no coinciden.");
    expect(newPasswordError("fruta123", "fruta123")).toBeNull();
  });
});
