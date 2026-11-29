import { describe, expect, it } from "vitest";
import { business, cartTotal, changeQuantity, matches, openingStatus, orderMessage, searchWords, validateOrder, whatsapp, type OrderForm } from "@/lib/shop";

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
  it("builds the WhatsApp order message", () => {
    const m = orderMessage({ 0: 0.5 }, { ...base, pago: "Bizum (te enviamos la solicitud)", entrega: "Envío a domicilio", dir: "Calle 1" });
    expect(m).toContain("Naranjas de mesa: 0,5 kg");
    expect(m).toContain("Dirección: Calle 1");
    expect(m).toContain("solicitud de Bizum");
    expect(m.endsWith("hora de entrega?")).toBe(true);
    expect(new URL(whatsapp(m)).pathname).toBe("/34643400559");
  });
});
