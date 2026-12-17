/* ===== DATOS DEL NEGOCIO ===== */
export const business = {
  nombre: "Frutas de mi pueblo",
  direccion: "Calle Basses, 3",
  telefono: "643400559",
  email: "[correo de contacto por completar]",
  titular: "Frutas de mi pueblo ([nombre fiscal y NIF por completar])",
  redes: {
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
    x: "https://x.com/",
  },
  prefijoWhatsApp: "34",
  asistenteUrl: "" as string, /* dirección del servicio de IA; vacío = respuestas automáticas */
  horario: [
    { dias: "Lunes a sábado", texto: "9:00 a 21:00" },
    { dias: "Domingos", texto: "9:00 a 15:00" },
  ],
  ofertas: [
    { e: "🍓", nombre: "Fresas", desc: "Bandeja de 500 g, recién llegadas", precio: "3,00 €/kg", antes: "4,00 €/kg", etiqueta: "Solo hoy" },
    { e: "🍊", nombre: "Saco de naranjas (5 kg)", desc: "Perfectas para zumo", precio: "7,00 €", antes: "9,00 €", etiqueta: "Oferta" },
    { e: "🍌", nombre: "Plátanos", desc: "De Canarias, en su punto", precio: "1,60 €/kg", antes: "2,10 €/kg", etiqueta: "Oferta" },
  ],
  /* abre/cierra en horas; 0 = domingo */
  horasApertura: { 0: [9, 15], 1: [9, 21], 2: [9, 21], 3: [9, 21], 4: [9, 21], 5: [9, 21], 6: [9, 21] } as Record<number, readonly [number, number]>,
  productos: [
    { e: "🍊", nombre: "Naranjas de mesa", desc: "Dulces y jugosas", precio: "1,80 €/kg", tags: "fruta cítrico zumo" },
    { e: "🍎", nombre: "Manzanas", desc: "Crujientes, de cultivo local", precio: "2,20 €/kg", tags: "fruta" },
    { e: "🍐", nombre: "Peras", desc: "Maduras y en su punto", precio: "2,40 €/kg", tags: "fruta" },
    { e: "🍌", nombre: "Plátanos", desc: "De Canarias", precio: "2,10 €/kg", tags: "fruta banana latino" },
    { e: "🍇", nombre: "Uvas", desc: "Sin pepitas", precio: "3,50 €/kg", tags: "fruta" },
    { e: "🍓", nombre: "Fresas", desc: "Recién llegadas", precio: "4,00 €/kg", tags: "fruta berries" },
    { e: "🍅", nombre: "Tomates de la huerta", desc: "Con sabor de verdad", precio: "2,90 €/kg", tags: "verdura hortaliza ensalada" },
    { e: "🥕", nombre: "Zanahorias", desc: "Para guisos y zumos", precio: "1,20 €/kg", tags: "verdura hortaliza" },
    { e: "🍋", nombre: "Limones", desc: "Ideales para aliñar y cocinar", precio: "2,50 €/kg", tags: "fruta cítrico" },
    { e: "🥝", nombre: "Kiwis", desc: "Ricos en vitamina C", precio: "3,20 €/kg", tags: "fruta" },
    { e: "🍑", nombre: "Melocotones", desc: "Maduros y aromáticos", precio: "3,00 €/kg", tags: "fruta verano durazno" },
    { e: "🍒", nombre: "Cerezas", desc: "De temporada, muy dulces", precio: "7,50 €/kg", tags: "fruta verano" },
    { e: "🥑", nombre: "Aguacates", desc: "Listos para comer", precio: "4,50 €/kg", tags: "fruta palta latino" },
    { e: "🥔", nombre: "Patatas", desc: "Para freír, cocer o asar", precio: "1,00 €/kg", tags: "verdura hortaliza papas" },
    { e: "🧅", nombre: "Cebollas", desc: "Dulces, de la zona", precio: "1,10 €/kg", tags: "verdura hortaliza" },
    { e: "🥒", nombre: "Pepinos", desc: "Frescos para ensalada", precio: "1,90 €/kg", tags: "verdura hortaliza ensalada" },
  ],
} as const;

export type Cart = Record<number, number>;

/* Catálogo editable desde /admin (los datos de arriba son el respaldo) */
export type CatalogProduct = { id: string; e: string; nombre: string; desc: string; precio: number; unidad: string; tags: string; foto: string | null };
export type CatalogOffer = { id: string; e: string; nombre: string; desc: string; precio: number; antes: number | null; unidad: string; etiqueta: string; foto: string | null };
const parsePrice = (t: string) => parseFloat(t.replace(",", "."));
const unitOf = (t: string) => (t.includes("/") ? t.split("/")[1]!.trim() : "");
export const priceLabel = (n: number, unidad: string) => n.toFixed(2).replace(".", ",") + " €" + (unidad ? "/" + unidad : "");
export const defaultProducts: CatalogProduct[] = business.productos.map((p, i) => ({ id: "p" + i, e: p.e, nombre: p.nombre, desc: p.desc, precio: parsePrice(p.precio), unidad: unitOf(p.precio), tags: p.tags, foto: null }));
export const defaultOffers: CatalogOffer[] = business.ofertas.map((o, i) => ({ id: "o" + i, e: o.e, nombre: o.nombre, desc: o.desc, precio: parsePrice(o.precio), antes: parsePrice(o.antes), unidad: unitOf(o.precio), etiqueta: o.etiqueta, foto: null }));
export const phoneDisplay = business.telefono.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
export const formatQuantity = (q: number) => String(q).replace(".", ",");
export const formatMoney = (n: number) => n.toFixed(2).replace(".", ",") + " €";
export function changeQuantity(q: number, d: number) {
  return Math.max(0, Math.round((q + d * 0.5) * 10) / 10);
}
export function cartTotal(cart: Cart, products: CatalogProduct[] = defaultProducts) {
  return products.reduce((t, p, i) => t + (cart[i] ?? 0) * p.precio, 0);
}
export function openingStatus(date: Date) {
  const [opens, closing] = business.horasApertura[date.getDay()] ?? [9, 21];
  const h = date.getHours() + date.getMinutes() / 60;
  return { open: h >= opens && h < closing, closing };
}
export function whatsapp(message: string, number: string = business.prefijoWhatsApp + business.telefono) {
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
}

/* Buscador */
const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const searchWords = (t: string) => norm(t).split(/\s+/).filter(Boolean).map(w => (w.length > 3 ? w.replace(/(es|s)$/, "") : w));
export function matches(words: string[], item: { nombre: string; desc: string; tags?: string }) {
  const h = norm(item.nombre + " " + item.desc + " " + (item.tags ?? ""));
  return words.every(w => h.includes(w));
}
/* Etiquetas del catálogo (p. ej. «latino» marca los productos de la sección Productos latinos). */
export const hasTag = (item: { tags?: string }, tag: string) => norm(item.tags ?? "").split(/[^a-z0-9]+/).includes(tag);

/* Asistente: respuestas automáticas */
export const mapsUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(business.nombre + ", " + business.direccion);
export type ChatReply = { texto: string; enlace?: { href: string; texto: string } };
export function chatReply(t: string, statusText: string, products: CatalogProduct[] = defaultProducts, offers: CatalogOffer[] = defaultOffers, whatsappNumber: string = business.prefijoWhatsApp + business.telefono): ChatReply {
  const n = norm(t), tiene = (...p: string[]) => p.some(x => n.includes(x));
  const wa2 = { href: whatsapp("Hola, tengo una pregunta: " + t, whatsappNumber), texto: "Preguntar por WhatsApp" };
  if (tiene("hola", "buenas", "buenos dias")) return { texto: "¡Hola! ¿En qué te ayudo? Puedo decirte el horario, las ofertas, los precios o cómo hacer un pedido." };
  if (tiene("horario", "hora", "abris", "abierto", "cerr", "abre")) return { texto: business.horario.map(x => x.dias + ": " + x.texto).join(". ") + ". " + statusText + "." };
  if (tiene("donde", "direccion", "ubicacion", "llegar", "calle")) return { texto: "Estamos en " + business.direccion + ".", enlace: { href: mapsUrl, texto: "Cómo llegar" } };
  if (tiene("oferta", "rebaja", "descuento", "barato")) return { texto: "Ofertas de hoy: " + offers.map(o => o.nombre + " a " + priceLabel(o.precio, o.unidad) + (o.antes != null ? " (antes " + priceLabel(o.antes, o.unidad) + ")" : "")).join("; ") + ". Válidas hasta fin de existencias.", enlace: { href: "#ofertas", texto: "Ver ofertas" } };
  if (tiene("telefono", "llamar", "contacto", "whatsapp", "movil")) return { texto: "Puedes llamarnos al " + phoneDisplay + " o escribirnos por WhatsApp.", enlace: wa2 };
  if (tiene("pago", "pagar", "bizum", "efectivo", "tarjeta")) return { texto: "Puedes pagar en efectivo al recoger o recibir el pedido, o por Bizum: el frutero te envía la solicitud cuando el pedido está preparado y pesado." };
  if (tiene("domicilio", "envio", "enviar", "reparto")) return { texto: "En el carrito puedes elegir envío a domicilio e indicar tu dirección. El frutero te confirmará si puede llevártelo y a qué hora." };
  if (tiene("pedido", "pedir", "comprar", "carrito", "encargar")) return { texto: "Elige los productos con el botón + (cada toque suma medio kilo), abre el carrito, rellena tus datos y pulsa Enviar pedido por WhatsApp. El frutero te lo confirma.", enlace: { href: "#productos", texto: "Ver productos" } };
  const ws = searchWords(t.replace(/[^\p{L}\p{N}\s]/gu, " ")).filter(w => w.length > 2);
  const hallados = products.filter(p => ws.some(w => norm(p.nombre + " " + p.tags).includes(w)));
  if (hallados.length) return { texto: hallados.map(p => p.nombre + ": " + priceLabel(p.precio, p.unidad)).join(". ") + ". La disponibilidad del día la confirma el frutero.", enlace: { href: "#productos", texto: "Ver productos" } };
  return { texto: "No estoy seguro de poder ayudarte con eso. Pregúntaselo directamente al frutero.", enlace: wa2 };
}

/* Carrito guardado en el dispositivo (por id de producto) */
export const CART_KEY = "fruteria-pedido";
export function cartToSaved(cart: Cart, products: CatalogProduct[]) {
  return Object.fromEntries(products.flatMap((p, i) => ((cart[i] ?? 0) > 0 ? [[p.id, cart[i] ?? 0] as const] : [])));
}
export function cartFromSaved(saved: unknown, products: CatalogProduct[]): Cart {
  const cart: Cart = {};
  if (!saved || typeof saved !== "object") return cart;
  products.forEach((p, i) => {
    const q = Number((saved as Record<string, unknown>)[p.id]);
    if (q > 0 && q < 100) cart[i] = q;
  });
  return cart;
}

/* Carrito: validación y mensaje */
export type OrderForm = { nombre: string; tipo: string; empresa: string; cif: string; entrega: string; dir: string; pago: string };
export type Field = keyof OrderForm;
export const cleanCif = (cif: string) => cif.toUpperCase().replace(/[\s-]/g, "");
export function validateOrder(f: OrderForm) {
  const faltan: string[] = [], avisos: string[] = [], invalid: Field[] = [];
  const v = (k: Field) => f[k].trim();
  const req = (k: Field, label: string, visible = true) => {
    const ok = !visible || v(k) !== "";
    if (!ok) { faltan.push(label); invalid.push(k); }
    return ok;
  };
  req("nombre", "Tu nombre");
  req("tipo", "Tipo de cliente (particular o empresa)");
  const emp = v("tipo") === "Empresa";
  req("empresa", "Nombre de la empresa", emp);
  const hayCif = req("cif", "CIF", emp);
  if (emp && hayCif && !/^([ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]|\d{8}[A-Z]|[XYZ]\d{7}[A-Z])$/.test(cleanCif(v("cif")))) {
    invalid.push("cif");
    avisos.push("El CIF no parece válido (ejemplo: B12345678).");
  }
  req("entrega", "Entrega (recoger o envío a domicilio)");
  const dom = v("entrega") === "Envío a domicilio";
  req("dir", "Dirección de entrega", dom);
  req("pago", "Forma de pago");
  const error = faltan.length || avisos.length
    ? (faltan.length ? ["Falta rellenar: " + faltan.join(", ") + "."] : []).concat(avisos).join(" ")
    : "";
  return { error, invalid, emp, dom };
}
export function orderMessage(cart: Cart, f: OrderForm, products: CatalogProduct[] = defaultProducts) {
  const { emp, dom } = validateOrder(f);
  const lines = products.flatMap((p, i) => ((cart[i] ?? 0) > 0 ? ["- " + p.nombre + ": " + formatQuantity(cart[i] ?? 0) + " " + (p.unidad || "ud.")] : []));
  const v = (k: Field) => f[k].trim();
  let m = "Hola, quiero hacer este pedido en " + business.nombre + ":\n" + lines.join("\n") + "\nTotal aproximado: " + formatMoney(cartTotal(cart, products));
  m += "\nCliente: " + v("nombre");
  m += emp ? "\nTipo: Empresa\nEmpresa: " + v("empresa") + "\nCIF: " + cleanCif(v("cif")) : "\nTipo: Particular";
  m += "\nEntrega: " + v("entrega");
  if (dom) m += "\nDirección: " + v("dir");
  m += "\nPago: " + v("pago");
  if (v("pago").startsWith("Bizum")) m += "\nCuando esté preparado, envíame la solicitud de Bizum por el importe exacto.";
  m += dom ? "\n¿Me confirmáis disponibilidad y hora de entrega?" : "\n¿Me confirmáis disponibilidad y hora de recogida?";
  return m;
}
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
