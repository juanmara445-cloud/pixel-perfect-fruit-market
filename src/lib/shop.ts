export const business = {
  "nombre": "Frutas de mi pueblo",
  "direccion": "Calle Basses, 3",
  "telefono": "643400559",
  "prefijoWhatsApp": "34",
  "horario": [
    {
      "dias": "Lunes a sábado",
      "texto": "9:00 a 21:00"
    },
    {
      "dias": "Domingos",
      "texto": "9:00 a 15:00"
    }
  ],
  "ofertas": [
    {
      "e": "🍓",
      "nombre": "Fresas",
      "desc": "Bandeja de 500 g, recién llegadas",
      "precio": "3,00 €/kg",
      "antes": "4,00 €/kg",
      "etiqueta": "Solo hoy"
    },
    {
      "e": "🍊",
      "nombre": "Saco de naranjas (5 kg)",
      "desc": "Perfectas para zumo",
      "precio": "7,00 €",
      "antes": "9,00 €",
      "etiqueta": "Oferta"
    },
    {
      "e": "🍌",
      "nombre": "Plátanos",
      "desc": "De Canarias, en su punto",
      "precio": "1,60 €/kg",
      "antes": "2,10 €/kg",
      "etiqueta": "Oferta"
    }
  ],
  "horasApertura": {
    "0": [
      9,
      15
    ],
    "1": [
      9,
      21
    ],
    "2": [
      9,
      21
    ],
    "3": [
      9,
      21
    ],
    "4": [
      9,
      21
    ],
    "5": [
      9,
      21
    ],
    "6": [
      9,
      21
    ]
  },
  "productos": [
    {
      "e": "🍊",
      "nombre": "Naranjas de mesa",
      "desc": "Dulces y jugosas",
      "precio": "1,80 €/kg"
    },
    {
      "e": "🍎",
      "nombre": "Manzanas",
      "desc": "Crujientes, de cultivo local",
      "precio": "2,20 €/kg"
    },
    {
      "e": "🍐",
      "nombre": "Peras",
      "desc": "Maduras y en su punto",
      "precio": "2,40 €/kg"
    },
    {
      "e": "🍌",
      "nombre": "Plátanos",
      "desc": "De Canarias",
      "precio": "2,10 €/kg"
    },
    {
      "e": "🍇",
      "nombre": "Uvas",
      "desc": "Sin pepitas",
      "precio": "3,50 €/kg"
    },
    {
      "e": "🍓",
      "nombre": "Fresas",
      "desc": "Recién llegadas",
      "precio": "4,00 €/kg"
    },
    {
      "e": "🍅",
      "nombre": "Tomates de la huerta",
      "desc": "Con sabor de verdad",
      "precio": "2,90 €/kg"
    },
    {
      "e": "🥕",
      "nombre": "Zanahorias",
      "desc": "Para guisos y zumos",
      "precio": "1,20 €/kg"
    }
  ]
} as const;
export type Cart = Record<number, number>;
export const formatQuantity = (quantity: number) => String(quantity).replace('.', ',');
export const formatMoney = (amount: number) => amount.toFixed(2).replace('.', ',') + ' €';
export function changeQuantity(quantity: number, direction: number) {
  return Math.max(0, Math.round((quantity + direction * 0.5) * 10) / 10);
}
export function cartTotal(cart: Cart) {
  return business.productos.reduce((total, product, index) => total + (cart[index] ?? 0) * parseFloat(product.precio.replace(',', '.')), 0);
}
export function openingStatus(date: Date) {
  const day = date.getDay();
  const closing = day === 0 ? 15 : 21;
  const hour = date.getHours() + date.getMinutes() / 60;
  return { open: hour >= 9 && hour < closing, closing };
}
export function whatsapp(message: string) {
  return 'https://wa.me/' + business.prefijoWhatsApp + business.telefono + '?text=' + encodeURIComponent(message);
}
export function orderMessage(cart: Cart, name: string, delivery: string) {
  const lines = business.productos.flatMap((product, index) => {
    const quantity = cart[index] ?? 0;
    return quantity > 0 ? ['- ' + product.nombre + ': ' + formatQuantity(quantity) + ' kg'] : [];
  });
  let message = 'Hola, quiero hacer este pedido en ' + business.nombre + ':\n' + lines.join('\n') + '\nTotal aproximado: ' + formatMoney(cartTotal(cart));
  if (name.trim()) message += '\nNombre: ' + name.trim();
  message += '\nEntrega: ' + delivery;
  return message + (delivery === 'Envío a domicilio' ? '\nOs paso la dirección por aquí. ¿Me confirmáis disponibilidad?' : '\n¿Me confirmáis disponibilidad y hora de recogida?');
}
