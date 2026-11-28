import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/logo-frutas-de-mi-pueblo.png.asset.json";
import { business, cartTotal, changeQuantity, formatMoney, formatQuantity, openingStatus, orderMessage, whatsapp, type Cart } from "@/lib/shop";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Frutas de mi pueblo · Frutería" },
    { name: "description", content: "Fruta y verdura de temporada en Calle Basses, 3. Consulta nuestras ofertas y prepara tu pedido por WhatsApp." },
    { property: "og:title", content: "Frutas de mi pueblo · Frutería" },
    { property: "og:description", content: "Productos de temporada, ofertas del día y pedidos por WhatsApp en tu frutería de pueblo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Quantity({ name, quantity, onChange }: { name: string; quantity: number; onChange: (direction: number) => void }) {
  return <div className="qty">
    <Button variant="quantity" aria-label={`Quitar medio kilo de ${name}`} onClick={() => onChange(-1)}><Minus /></Button>
    <span className="q" aria-live="polite">{formatQuantity(quantity)} kg</span>
    <Button variant="quantity" aria-label={`Añadir medio kilo de ${name}`} onClick={() => onChange(1)}><Plus /></Button>
  </div>;
}

function Index() {
  const [now, setNow] = useState<Date | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [name, setName] = useState("");
  const [delivery, setDelivery] = useState("Recoger en tienda");
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const status = now ? openingStatus(now) : null;
  const items = business.productos.flatMap((product, index) => (cart[index] ?? 0) > 0 ? [{ product, index, quantity: cart[index] ?? 0 }] : []);
  const total = formatMoney(cartTotal(cart));
  const contact = whatsapp("Hola, quiero hacer un pedido en " + business.nombre);
  function update(index: number, direction: number) {
    setCart(current => ({ ...current, [index]: changeQuantity(current[index] ?? 0, direction) }));
  }
  return <>
    <div className="wrap">
      <header>
        <a className="brand" href="#" aria-label={business.nombre}><img className="brand-logo" src={logoAsset.url} alt={business.nombre} width={1516} height={993} /></a>
        <Button variant="shop" asChild><a href={contact} target="_blank" rel="noopener noreferrer">Contáctanos</a></Button>
      </header>
      <main>
        <div className="hero">
          <div className={`status ${status ? status.open ? "open" : "closed" : ""}`} role="status"><span className="dot" /><span>{status ? status.open ? `Abierto ahora · cerramos a las ${status.closing}:00` : "Cerrado ahora" : "Comprobando horario…"}</span></div>
          <h1>{business.nombre}</h1>
          <p>Fruta y verdura de temporada, elegida cada mañana. Pásate por la tienda o haz tu pedido por WhatsApp y te lo dejamos preparado.</p>
          <div className="cta">
            <Button variant="shop" asChild><a href={contact} target="_blank" rel="noopener noreferrer">Hacer un pedido</a></Button>
            <Button variant="shopOffer" asChild><a href="#ofertas">Ofertas del día</a></Button>
            <Button variant="shopOutline" asChild><a href="#productos">Ver productos</a></Button>
          </div>
        </div>
        <section id="ofertas">
          <h2>Ofertas del día</h2>
          <p className="sub">Válidas solo hoy, {now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }) ?? "…"}, o hasta fin de existencias.</p>
          <div className="grid">{business.ofertas.map(offer => <article className="prod" key={offer.nombre}>
            <span className="tag">{offer.etiqueta}</span><div className="e" aria-hidden="true">{offer.e}</div>
            <h3>{offer.nombre}</h3><p>{offer.desc}</p>
            <span className="price">{offer.precio} <s className="old">{offer.antes}</s></span>
            <div className="qty"><Button variant="shop" asChild><a href={whatsapp(`Hola, quiero aprovechar la oferta de hoy: ${offer.nombre} (${offer.precio}) en ${business.nombre}`)} target="_blank" rel="noopener noreferrer">Pedir esta oferta</a></Button></div>
          </article>)}</div>
        </section>
        <section id="productos">
          <h2>Productos de temporada</h2>
          <p className="sub">Precios orientativos por kilo. Pregúntanos por la disponibilidad del día.</p>
          <div className="grid">{business.productos.map((product, index) => <article className={`prod ${(cart[index] ?? 0) > 0 ? "sel" : ""}`} key={product.nombre}>
            <div className="e" aria-hidden="true">{product.e}</div><h3>{product.nombre}</h3><p>{product.desc}</p><span className="price">{product.precio}</span>
            <Quantity name={product.nombre} quantity={cart[index] ?? 0} onChange={direction => update(index, direction)} />
          </article>)}</div>
        </section>
        <section id="horario">
          <h2>Horario y ubicación</h2><p className="sub">Estamos en el centro del pueblo, fáciles de encontrar.</p>
          <div className="hours">
            <div className="card"><h3>Horario</h3>{business.horario.map(hours => <p key={hours.dias}><strong>{hours.dias}:</strong> {hours.texto}</p>)}<p className="today">{status ? status.open ? `Hoy estamos abiertos hasta las ${status.closing}:00.` : "Ahora mismo estamos cerrados." : ""}</p></div>
            <div className="card"><h3>Dónde estamos</h3><p>{business.direccion}</p><p>Teléfono: <a href={`tel:+${business.prefijoWhatsApp}${business.telefono}`}>643 400 559</a></p><p className="contact-map"><Button variant="shopOutline" asChild><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(business.nombre + ", " + business.direccion)} target="_blank" rel="noopener noreferrer">Cómo llegar</a></Button></p></div>
          </div>
        </section>
      </main>
      <footer>© {now?.getFullYear() ?? ""} {business.nombre}. Web de demostración: productos y precios de ejemplo.</footer>
    </div>
    {items.length > 0 && <div className="bar"><span className="bar-info" aria-live="polite">{items.length} {items.length === 1 ? "producto" : "productos"} · aprox. {total}</span><Button variant="shop" onClick={() => setCartOpen(true)}>Ver carrito</Button></div>}
    <Dialog.Root open={cartOpen && items.length > 0} onOpenChange={setCartOpen}>
      <Dialog.Portal><Dialog.Overlay className="cart-ov" /><Dialog.Content className="cart-panel" aria-describedby={undefined}>
        <div className="cart-head"><Dialog.Title>Tu carrito</Dialog.Title><Dialog.Close asChild><Button variant="cartIcon" aria-label="Cerrar carrito"><X /></Button></Dialog.Close></div>
        <ul className="cart-list">{items.map(({ product, index, quantity }) => <li key={product.nombre}><span>{product.e} {product.nombre}</span><Quantity name={product.nombre} quantity={quantity} onChange={direction => update(index, direction)} /><Button variant="cartIcon" aria-label={`Eliminar ${product.nombre}`} onClick={() => setCart(current => ({ ...current, [index]: 0 }))}><Trash2 /></Button></li>)}</ul>
        <p className="cart-total">Total aproximado: {total}</p>
        <label>Tu nombre<input type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} /></label>
        <label>Entrega<select value={delivery} onChange={event => setDelivery(event.target.value)}><option>Recoger en tienda</option><option>Envío a domicilio</option></select></label>
        <Button variant="shop" asChild><a href={whatsapp(orderMessage(cart, name, delivery))} target="_blank" rel="noopener noreferrer">Enviar pedido por WhatsApp</a></Button>
        <Button variant="shopOutline" onClick={() => { setCart({}); setCartOpen(false); }}>Vaciar carrito</Button>
      </Dialog.Content></Dialog.Portal>
    </Dialog.Root>
  </>;
}