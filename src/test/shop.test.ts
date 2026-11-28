import { describe, expect, it } from "vitest";
import { business, cartTotal, changeQuantity, openingStatus, orderMessage, whatsapp } from "@/lib/shop";

describe("Uploaded shop rules", () => {
  it("changes quantities by half a kilo without going below zero", () => {
    expect(changeQuantity(0, 1)).toBe(0.5);
    expect(changeQuantity(0.5, 1)).toBe(1);
    expect(changeQuantity(0, -1)).toBe(0);
  });
  it("uses all eight uploaded per-kilo prices", () => {
    expect(business.productos.map(product => product.precio)).toEqual(["1,80 €/kg", "2,20 €/kg", "2,40 €/kg", "2,10 €/kg", "3,50 €/kg", "4,00 €/kg", "2,90 €/kg", "1,20 €/kg"]);
    expect(cartTotal({ 0: 0.5, 1: 1 })).toBeCloseTo(3.1);
  });
  it("preserves the three uploaded offers", () => {
    expect(business.ofertas.map(offer => [offer.precio, offer.antes])).toEqual([["3,00 €/kg", "4,00 €/kg"], ["7,00 €", "9,00 €"], ["1,60 €/kg", "2,10 €/kg"]]);
  });
  it("opens Monday through Saturday from 9 to 21", () => {
    for (let day = 23; day <= 28; day++) {
      expect(openingStatus(new Date(2026, 10, day, 8, 59)).open).toBe(false);
      expect(openingStatus(new Date(2026, 10, day, 9)).open).toBe(true);
      expect(openingStatus(new Date(2026, 10, day, 20, 59)).open).toBe(true);
      expect(openingStatus(new Date(2026, 10, day, 21)).open).toBe(false);
    }
  });
  it("opens Sunday from 9 to 15", () => {
    expect(openingStatus(new Date(2026, 10, 29, 9)).open).toBe(true);
    expect(openingStatus(new Date(2026, 10, 29, 14, 59)).open).toBe(true);
    expect(openingStatus(new Date(2026, 10, 29, 15)).open).toBe(false);
  });
  it("hands the quantities, total, customer, and delivery to the uploaded WhatsApp number", () => {
    const message = orderMessage({ 0: 0.5, 1: 1 }, " Ana ", "Envío a domicilio");
    expect(message).toContain("Naranjas de mesa: 0,5 kg");
    expect(message).toContain("Total aproximado: 3,10 €");
    expect(message).toContain("Nombre: Ana");
    expect(message).toContain("Entrega: Envío a domicilio");
    expect(new URL(whatsapp(message)).pathname).toBe("/34643400559");
    expect(new URL(whatsapp(message)).searchParams.get("text")).toBe(message);
  });
});