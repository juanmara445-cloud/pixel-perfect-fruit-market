import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  business, CART_KEY, cartFromSaved, cartToSaved, cartTotal, chatReply, changeQuantity, hasTag, mapsUrl, formatMoney, formatQuantity, matches, openingStatus, orderMessage,
  phoneDisplay, priceLabel, searchWords, validEmail, validateOrder, whatsapp as whatsappLink, type Cart, type CatalogProduct, type ChatReply, type Field, type OrderForm,
} from "@/lib/shop";
import { fetchCatalog } from "@/lib/catalog";
import { accountQuery, signOutAccount } from "@/lib/account";
import { getShopSettings } from "@/lib/shop-settings.functions";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Frutas de mi pueblo · Frutería" },
    { name: "description", content: "Fruta y verdura de temporada en Calle Basses, 3. Consulta nuestras ofertas y prepara tu pedido por WhatsApp." },
    { property: "og:title", content: "Frutas de mi pueblo · Frutería" },
    { property: "og:description", content: "Productos de temporada, ofertas del día y pedidos por WhatsApp en tu frutería de pueblo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "theme-color", content: "#F6FAEC" },
  ] }),
  loader: async ({ context }) => {
    const [catalog] = await Promise.all([fetchCatalog(), context.queryClient.ensureQueryData({ queryKey: ["shop-settings"], queryFn: () => getShopSettings() })]);
    return catalog;
  },
  errorComponent: () => <p className="p-8">No se pudo cargar la tienda. Recarga la página para intentarlo de nuevo.</p>,
  notFoundComponent: () => <p className="p-8">Página no encontrada.</p>,
  component: Index,
});

const redesNombres = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X (Twitter)" } as const;
const redesIconos = {
  instagram: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>,
  facebook: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10v4h3v7h4v-7h3l1-4h-4V8a1 1 0 0 1 1-1h3V3h-3a5 5 0 0 0-5 5v2H7" /></svg>,
  youtube: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" /><path d="M10 9l5 3-5 3z" /></svg>,
  x: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l11.733 16H20L8.267 4z" /><path d="M4 20l6.768-6.768m2.46-2.46L20 4" /></svg>,
};
const emptyForm: OrderForm = { nombre: "", tipo: "", empresa: "", cif: "", entrega: "", dir: "", pago: "" };
const mapa = mapsUrl;
const chips = ["Horario", "Ofertas de hoy", "¿Dónde estáis?", "¿Cómo hago un pedido?"];
type Bubble = ChatReply & { rol: "yo" | "bot" };

function Qty({ n, i, q, onChange }: { n: string; i: number; q: number; onChange: (i: number, d: number) => void }) {
  return <>
    <button type="button" aria-label={`Quitar medio kilo de ${n}`} onClick={() => onChange(i, -1)}>−</button>
    <span className="q" aria-live="polite">{formatQuantity(q)} kg</span>
    <button type="button" aria-label={`Añadir medio kilo de ${n}`} onClick={() => onChange(i, 1)}>+</button>
  </>;
}

function ProdCard({ p, i, q, hidden, onQty, onFoto }: { p: CatalogProduct; i: number; q: number; hidden: boolean; onQty: (i: number, d: number) => void; onFoto: (f: { src: string; alt: string }) => void }) {
  return <article className={`prod${q > 0 ? " sel" : ""}`} hidden={hidden}>
    {p.foto ? <FotoBoton src={p.foto} alt={p.nombre} onOpen={onFoto} /> : <div className="e" aria-hidden="true">{p.e}</div>}<h3>{p.nombre}</h3><p>{p.desc}</p><span className="price">{priceLabel(p.precio, p.unidad)}</span>
    <div className="qty"><Qty n={p.nombre} i={i} q={q} onChange={onQty} /></div>
  </article>;
}

function FotoBoton({ src, alt, onOpen }: { src: string; alt: string; onOpen: (f: { src: string; alt: string }) => void }) {
  return <button type="button" className="foto-btn" aria-label={`Ver ${alt} en pantalla completa`} onClick={() => onOpen({ src, alt })}>
    <img className="foto" src={src} alt={alt} loading="lazy" />
    <span className="foto-clip" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg></span>
  </button>;
}

function Index() {
  const { productos, ofertas } = Route.useLoaderData();
  const { data: settings } = useSuspenseQuery({ queryKey: ["shop-settings"], queryFn: () => getShopSettings() });
  const whatsapp = (message: string) => whatsappLink(message, settings.whatsapp_number);
  const contact = whatsapp("Hola, quiero hacer un pedido en " + business.nombre);
  const qc = useQueryClient();
  const account = useQuery(accountQuery).data;
  const isAdmin = !!account?.admin;
  const [accOpen, setAccOpen] = useState(false);
  const accRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState<OrderForm>(emptyForm);
  const [invalid, setInvalid] = useState<Field[]>([]);
  const [cartErr, setCartErr] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [subMsg, setSubMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const menuRef = useRef<HTMLElement>(null);
  const privRef = useRef<HTMLDetailsElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const [cartReady, setCartReady] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [fotoView, setFotoView] = useState<{ src: string; alt: string } | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [chatIn, setChatIn] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const chatInRef = useRef<HTMLInputElement>(null);
  const hist = useRef<{ role: string; content: string }[]>([]);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60000);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setCartOpen(false); setMenuOpen(false); setChatOpen(false); setAccOpen(false); setFotoView(null); } };
    const onClick = (e: globalThis.MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); if (!accRef.current?.contains(e.target as Node)) setAccOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { clearInterval(t); document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  const words = searchWords(query.trim());
  const searching = words.length > 0;
  useEffect(() => { document.body.classList.toggle("buscando", searching); }, [searching]);
  /* El administrador ve una barra fija para volver a su panel; la cabecera baja para dejarle sitio. */
  useEffect(() => {
    document.documentElement.classList.toggle("con-admin", isAdmin);
    return () => document.documentElement.classList.remove("con-admin");
  }, [isAdmin]);

  const status = now ? openingStatus(now) : null;
  const items = productos.flatMap((p, i) => ((cart[i] ?? 0) > 0 ? [{ p, i, q: cart[i] ?? 0 }] : []));
  const total = formatMoney(cartTotal(cart, productos));
  const offerHits = ofertas.map(o => !searching || matches(words, o));
  const prodHits = productos.map(p => !searching || matches(words, p));
  const latinoFlags = productos.map(p => hasTag(p, "latino"));
  const hasLatinos = latinoFlags.some(Boolean);
  const latinoHits = productos.map((p, i) => latinoFlags[i] && prodHits[i]);
  const noResults = searching && !offerHits.some(Boolean) && !prodHits.some(Boolean);

  const statusText = status ? (status.open ? `Abierto ahora · cerramos a las ${status.closing}:00` : "Cerrado ahora") : "Comprobando horario…";

  /* El carrito se recuerda en este dispositivo */
  useEffect(() => {
    try { setCart(cartFromSaved(JSON.parse(localStorage.getItem(CART_KEY) || "{}"), productos)); } catch { /* sin almacenamiento */ }
    setCartReady(true);
  }, [productos]);
  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cartToSaved(cart, productos))); } catch { /* sin almacenamiento */ }
  }, [cart, cartReady, productos]);

  /* Asistente */
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [bubbles]);
  useEffect(() => { if (chatOpen) chatInRef.current?.focus(); }, [chatOpen]);
  function openChat() {
    setChatOpen(true);
    setBubbles(b => (b.length ? b : [{ rol: "bot", texto: "¡Hola! Soy el asistente de " + business.nombre + ". Puedo ayudarte con el horario, las ofertas, los productos y los pedidos." }]));
  }
  async function reply(t: string): Promise<ChatReply> {
    if (business.asistenteUrl) {
      try {
        const r = await fetch(business.asistenteUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mensajes: hist.current }) });
        if (r.ok) { const j = (await r.json()) as { respuesta?: unknown } | null; if (j?.respuesta) return { texto: String(j.respuesta) }; }
      } catch { /* respuestas automáticas */ }
    }
    return chatReply(t, statusText, productos, ofertas, settings.whatsapp_number);
  }
  async function sendChat(text: string) {
    const t = text.trim();
    if (!t) return;
    setBubbles(b => [...b, { rol: "yo", texto: t }]);
    hist.current.push({ role: "user", content: t });
    const r = await reply(t);
    setBubbles(b => [...b, { rol: "bot", ...r }]);
    hist.current.push({ role: "assistant", content: r.texto });
  }
  function chatLink(e: MouseEvent<HTMLAnchorElement>, href: string) {
    e.preventDefault();
    setChatOpen(false);
    document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }

  function update(i: number, d: number) {
    setCart(c => ({ ...c, [i]: d === 0 ? 0 : changeQuantity(c[i] ?? 0, d) }));
  }
  function setField(k: Field, value: string) {
    setForm(f => ({ ...f, [k]: value }));
    setInvalid(list => list.filter(x => x !== k));
  }
  const cls = (k: Field) => (invalid.includes(k) ? "falta" : undefined);

  function send(e: MouseEvent<HTMLAnchorElement>) {
    const v = validateOrder(form);
    setInvalid(v.invalid);
    if (v.error) {
      e.preventDefault();
      setCartErr(v.error);
      const first = v.invalid[0];
      if (first) cartRef.current?.querySelector<HTMLElement>(`#c-${first}`)?.focus();
      return;
    }
    setCartErr("");
    e.currentTarget.href = whatsapp(orderMessage(cart, form, productos));
  }

  function subscribe(e: FormEvent) {
    e.preventDefault();
    if (!validEmail(email)) return setSubMsg({ text: "Escribe un correo electrónico válido.", ok: false });
    if (!consent) return setSubMsg({ text: "Para suscribirte, acepta la política de privacidad.", ok: false });
    setSubMsg({ text: "¡Gracias! Esto es una demostración: el correo todavía no se guarda en ningún sitio.", ok: true });
    setEmail(""); setConsent(false);
  }

  function menuGo(e: MouseEvent<HTMLAnchorElement>, id: string) {
    e.preventDefault();
    setMenuOpen(false);
    setQuery("");
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }));
  }

  return <>
    {isAdmin && <div className="admin-bar" role="region" aria-label="Vista del administrador">
      <span>👁 Vista previa: así ve la tienda tu cliente</span>
      <Link className="btn hot" to="/admin">Volver al panel</Link>
    </div>}
    <div className="wrap">
      <header>
        <button type="button" className="menu-btn" aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"} aria-expanded={menuOpen} aria-controls="menu" onClick={e => { e.nativeEvent.stopImmediatePropagation(); setMenuOpen(o => !o); }}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav className="menu" id="menu" aria-label="Menú principal" hidden={!menuOpen} ref={menuRef}>
          <a href="#productos" onClick={e => menuGo(e, "productos")}>De temporada</a>
          <a href="#ofertas" onClick={e => menuGo(e, "ofertas")}>Ofertas</a>
          {hasLatinos && <a href="#latinos" onClick={e => menuGo(e, "latinos")}>Productos latinos</a>}
          <a href="#suscripcion" onClick={e => menuGo(e, "suscripcion")}>Suscripciones</a>
          {isAdmin && <Link to="/admin">Panel de la tienda</Link>}
          {account === null && <Link to="/auth">Iniciar sesión</Link>}
        </nav>
        <div className="search">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input id="buscar" type="search" placeholder="Buscar productos…" aria-label="Buscar productos" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="hdr-actions">
          <button type="button" className="cart-btn" aria-label="Abrir carrito" onClick={() => setCartOpen(true)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M3 4h2l2.4 11h11l2-8H6.2" /></svg><span className="badge" hidden={items.length === 0}>{items.length}</span></button>
          <a className="cart-btn" href={contact} aria-label="Contáctanos por WhatsApp" title="Contáctanos" style={{ color: "var(--leaf)" }}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" fill="currentColor" /></svg></a>
          {account
            ? <div className="acc" ref={accRef}>
                <button type="button" className="acc-btn" aria-label="Mi cuenta" aria-expanded={accOpen} aria-controls="acc-menu" onClick={() => setAccOpen(o => !o)}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="10" r="3" /><path d="M6.5 18.2c1.2-2 3.2-3.2 5.5-3.2s4.3 1.2 5.5 3.2" /></svg><span>Mi cuenta</span></button>
                <div className="menu acc-menu" id="acc-menu" hidden={!accOpen}>
                  <p className="who">{isAdmin ? "Administrador" : "Cliente"}<br /><span>{account.email}</span></p>
                  {isAdmin && <Link to="/admin">Panel de la tienda</Link>}
                  <button type="button" onClick={() => { setAccOpen(false); void signOutAccount(qc); }}>Cerrar sesión</button>
                </div>
              </div>
            : account === null && <Link className="acc-btn" to="/auth" aria-label="Iniciar sesión"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 8l4 4-4 4M14 12H4" /></svg><span>Entrar</span></Link>}
        </div>
      </header>

      <main>
        <div className="hero hero-grid">
          <div>
            <div className={`status ${status ? (status.open ? "open" : "closed") : ""}`}><span className="dot" /><span>{statusText}</span></div>
            <h1>{business.nombre}</h1>
            <p>Fruta y verdura de temporada, elegida cada mañana. Pásate por la tienda o haz tu pedido por WhatsApp y te lo dejamos preparado.</p>
            <div className="cta">
              <a className="btn" href={contact}>Hacer un pedido</a>
              <a className="btn hot" href="#ofertas">Ofertas del día</a>
              {hasLatinos && <a className="btn alt" href="#latinos">Productos latinos</a>}
              <a className="btn alt" href="#productos">Ver productos</a>
            </div>
          </div>
          <div className="logo-card"><img src="/logo-frutas-de-mi-pueblo.webp" width={1430} height={913} alt="Logotipo de Frutas de mi pueblo" fetchPriority="high" /></div>
        </div>

        <section id="ofertas" hidden={searching && !offerHits.some(Boolean)}>
          <h2>Ofertas del día</h2>
          <p className="sub">Válidas solo hoy, <span>{now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }) ?? ""}</span>, o hasta fin de existencias.</p>
          <div className="grid">{ofertas.map((o, i) => <article className="prod" key={o.id} hidden={!offerHits[i]}>
            <span className="tag">{o.etiqueta}</span>{o.foto ? <FotoBoton src={o.foto} alt={o.nombre} onOpen={setFotoView} /> : <div className="e" aria-hidden="true">{o.e}</div>}<h3>{o.nombre}</h3><p>{o.desc}</p>
            <span className="price">{priceLabel(o.precio, o.unidad)} {o.antes != null && <s className="old">{priceLabel(o.antes, o.unidad)}</s>}</span>
            <div className="qty"><a className="btn" href={whatsapp("Hola, quiero aprovechar la oferta de hoy: " + o.nombre + " (" + priceLabel(o.precio, o.unidad) + ") en " + business.nombre)} target="_blank" rel="noopener">Pedir esta oferta</a></div>
          </article>)}</div>
        </section>

        <section id="productos">
          <h2>Productos de temporada</h2>
          <p className="sub">Precios orientativos por kilo. Pregúntanos por la disponibilidad del día.</p>
          <div className="grid">{productos.map((p, i) => <ProdCard key={p.id} p={p} i={i} q={cart[i] ?? 0} hidden={!!(!prodHits[i] || latinoFlags[i])} onQty={update} onFoto={setFotoView} />)}</div>
          <p className="sub" hidden={!noResults}>No encontramos ese producto. <a href={whatsapp("Hola, ¿tenéis " + query.trim() + "?")} target="_blank" rel="noopener">Pregúntanos por WhatsApp</a>, quizá lo tengamos.</p>
        </section>

        {hasLatinos && <section id="latinos" hidden={searching && !latinoHits.some(Boolean)}>
          <h2>Productos latinos</h2>
          <p className="sub">Sabores de casa: lo que no puede faltar en una cocina latinoamericana.</p>
          <div className="grid">{productos.map((p, i) => <ProdCard key={p.id} p={p} i={i} q={cart[i] ?? 0} hidden={!!(!prodHits[i] || !latinoFlags[i])} onQty={update} onFoto={setFotoView} />)}</div>
        </section>}

        <section id="horario">
          <h2>Horario y ubicación</h2>
          <p className="sub">Estamos en el centro del pueblo, fáciles de encontrar.</p>
          <div className="hours">
            <div className="card"><h3>Horario</h3>{business.horario.map(h => <p key={h.dias}><strong>{h.dias}:</strong> {h.texto}</p>)}<p className="today">{status ? (status.open ? `Hoy estamos abiertos hasta las ${status.closing}:00.` : "Ahora mismo estamos cerrados.") : ""}</p></div>
            <div className="card"><h3>Dónde estamos</h3><p>{business.direccion}</p><p>Teléfono: <a href={`tel:+${business.prefijoWhatsApp}${business.telefono}`}>{phoneDisplay}</a></p><p style={{ marginTop: 14 }}><a className="btn alt" href={mapa} target="_blank" rel="noopener">Cómo llegar</a></p></div>
          </div>
        </section>

        <section id="redes">
          <h2>Síguenos en redes</h2>
          <p className="sub">Entérate de las novedades y las ofertas de cada día.</p>
          <div className="redes">{(Object.keys(business.redes) as (keyof typeof business.redes)[]).map(k =>
            <a key={k} className={`r-${k}`} href={business.redes[k]} target="_blank" rel="noopener" aria-label={redesNombres[k]} title={redesNombres[k]}>{redesIconos[k]}</a>)}</div>
        </section>

        <section id="suscripcion">
          <h2>Recibe las ofertas del día</h2>
          <p className="sub">Suscríbete con tu correo y te avisamos de las ofertas de la frutería. Puedes darte de baja cuando quieras.</p>
          <form className="sub-form" noValidate onSubmit={subscribe}>
            <div className="sub-row">
              <label className="sr" htmlFor="sub-email">Correo electrónico</label>
              <input id="sub-email" type="email" autoComplete="email" placeholder="tucorreo@ejemplo.com" required value={email} onChange={e => setEmail(e.target.value)} />
              <button type="submit" className="btn">Suscribirme</button>
            </div>
            <label className="check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /><span>He leído y acepto la <a href="#privacidad" onClick={() => { if (privRef.current) privRef.current.open = true; }}>política de privacidad</a> y quiero recibir ofertas por correo electrónico.</span></label>
            <p className={`msg${subMsg ? (subMsg.ok ? " ok" : " err") : ""}`} role="status" aria-live="polite">{subMsg?.text}</p>
          </form>
          <details className="priv" id="privacidad" ref={privRef}>
            <summary>Política de privacidad</summary>
            <div>
              <p><strong>Responsable:</strong> {business.titular}. {business.direccion}. Teléfono {phoneDisplay}. Correo: {business.email}.</p>
              <p><strong>Qué datos tratamos:</strong> únicamente tu correo electrónico.</p>
              <p><strong>Para qué:</strong> enviarte por correo las ofertas del día y las novedades de la frutería.</p>
              <p><strong>Base legal:</strong> tu consentimiento, que puedes retirar en cualquier momento sin que afecte a lo ya enviado.</p>
              <p><strong>Cuánto tiempo:</strong> hasta que te des de baja o retires tu consentimiento.</p>
              <p><strong>A quién se comunican:</strong> no cedemos tus datos a terceros, salvo obligación legal. El servicio que envía los correos actúa como encargado del tratamiento.</p>
              <p><strong>Tus derechos:</strong> puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a {business.email}. También puedes darte de baja desde cualquier correo que recibas.</p>
              <p><strong>Reclamaciones:</strong> si crees que no tratamos bien tus datos, puedes acudir a la Agencia Española de Protección de Datos (www.aepd.es).</p>
              <p className="nota">Texto modelo de demostración. Debe revisarse y completarse con los datos reales antes de usarlo en un negocio.</p>
            </div>
          </details>
        </section>
      </main>

      <footer>
        <div className="foot-grid">
          <div>
            <h3>{business.nombre}</h3>
            <p>{business.direccion}</p>
            <p><a href={mapa} target="_blank" rel="noopener">Cómo llegar</a></p>
          </div>
          <div>
            <h3>Contacto</h3>
            <p>Teléfono: <a href={`tel:+${business.prefijoWhatsApp}${business.telefono}`}>{phoneDisplay}</a></p>
            <p><a href={contact}>Escríbenos por WhatsApp</a></p>
          </div>
          <div>
            <h3>Horario</h3>
            {business.horario.map(h => <p key={h.dias}><strong>{h.dias}:</strong> {h.texto}</p>)}
          </div>
        </div>
        <p className="foot-copy">© {now?.getFullYear() ?? ""} {business.nombre}. <a className="foot-top" href="#productos">Ver productos</a> · <a href="#horario">Horario y ubicación</a></p>
      </footer>
    </div>

    <div className="bar" id="bar" hidden={items.length === 0}>
      <span className="bar-info">{items.length} {items.length === 1 ? "producto" : "productos"} · aprox. {total}</span>
      <button type="button" className="btn" onClick={() => setCartOpen(true)}>Ver carrito</button>
    </div>
    <div className="cart-ov" hidden={!cartOpen} onClick={e => { if (e.target === e.currentTarget) setCartOpen(false); }}>
      <div className={`cart-panel${items.length === 0 ? " is-empty" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cart-t" ref={cartRef}>
        <div className="cart-head"><h2 id="cart-t">Tu carrito</h2><button type="button" aria-label="Cerrar carrito" onClick={() => setCartOpen(false)}>✕</button></div>
        <ul className="cart-list">{items.map(({ p, i, q }) => <li key={p.id}>
          <span>{p.e} {p.nombre}</span><span className="linea-total">{formatMoney(q * p.precio)}</span><span className="qty"><Qty n={p.nombre} i={i} q={q} onChange={update} /></span>
          <button type="button" className="rm" aria-label={`Eliminar ${p.nombre}`} onClick={() => update(i, 0)}>🗑</button>
        </li>)}{items.length === 0 && <li className="vacio">Tu carrito está vacío. Añade productos con el botón +.</li>}</ul>
        <p className="cart-total">Total aproximado: {total}</p>
        <p className="sub" style={{ margin: 0, fontSize: ".9rem" }}>Todos los campos son obligatorios.</p>
        <label>Tu nombre<input id="c-nombre" className={cls("nombre")} type="text" autoComplete="name" value={form.nombre} onChange={e => setField("nombre", e.target.value)} /></label>
        <label>Tipo de cliente<select id="c-tipo" className={cls("tipo")} value={form.tipo} onChange={e => setField("tipo", e.target.value)}><option value="">Selecciona…</option><option>Particular</option><option>Empresa</option></select></label>
        <div className="emp" hidden={form.tipo !== "Empresa"}>
          <label>Nombre de la empresa<input id="c-empresa" className={cls("empresa")} type="text" autoComplete="organization" value={form.empresa} onChange={e => setField("empresa", e.target.value)} /></label>
          <label>CIF (o NIF si eres autónomo)<input id="c-cif" className={cls("cif")} type="text" placeholder="B12345678" autoCapitalize="characters" value={form.cif} onChange={e => setField("cif", e.target.value)} /></label>
        </div>
        <label>Entrega<select id="c-entrega" className={cls("entrega")} value={form.entrega} onChange={e => setField("entrega", e.target.value)}><option value="">Selecciona…</option><option>Recoger en tienda</option><option>Envío a domicilio</option></select></label>
        <label hidden={form.entrega !== "Envío a domicilio"}>Dirección de entrega<input id="c-dir" className={cls("dir")} type="text" autoComplete="street-address" value={form.dir} onChange={e => setField("dir", e.target.value)} /></label>
        <label>Forma de pago<select id="c-pago" className={cls("pago")} value={form.pago} onChange={e => setField("pago", e.target.value)}><option value="">Selecciona…</option><option>Efectivo (al recoger o recibir)</option><option>Bizum (te enviamos la solicitud)</option></select></label>
        <p className="msg err" role="alert" hidden={!cartErr}>{cartErr}</p>
        <a className="btn" href="#" target="_blank" rel="noopener" onClick={send}>Enviar pedido por WhatsApp</a>
        <button type="button" className="btn alt" onClick={() => setCart({})}>Vaciar carrito</button>
      </div>
    </div>
    <button type="button" className="chat-fab" aria-label="Abrir asistente" aria-expanded={chatOpen} aria-controls="chat" hidden={chatOpen} onClick={openChat}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg><span>Asistente</span></button>
    <div className="chat" id="chat" role="dialog" aria-label="Asistente virtual" hidden={!chatOpen}>
      <div className="chat-head"><strong>Asistente de la frutería</strong><button type="button" aria-label="Cerrar asistente" onClick={() => setChatOpen(false)}>✕</button></div>
      <div className="chat-log" role="log" aria-live="polite" ref={logRef}>{bubbles.map((b, i) => <div className={`b ${b.rol}`} key={i}>{b.texto}{b.enlace && <><br />{b.enlace.href.startsWith("#")
        ? <a href={b.enlace.href} onClick={e => chatLink(e, b.enlace!.href)}>{b.enlace.texto}</a>
        : <a href={b.enlace.href} target="_blank" rel="noopener">{b.enlace.texto}</a>}</>}</div>)}</div>
      <div className="chips">{bubbles.length > 0 && chips.map(x => <button type="button" className="chip" key={x} onClick={() => sendChat(x)}>{x}</button>)}</div>
      <form className="chat-form" onSubmit={e => { e.preventDefault(); const v = chatIn; setChatIn(""); void sendChat(v); }}><label className="sr" htmlFor="chat-in">Escribe tu pregunta</label><input id="chat-in" type="text" autoComplete="off" placeholder="Escribe tu pregunta…" ref={chatInRef} value={chatIn} onChange={e => setChatIn(e.target.value)} /><button type="submit" className="btn">Enviar</button></form>
    </div>
    {fotoView && <div className="foto-ov" onClick={e => { if (e.target === e.currentTarget) setFotoView(null); }}>
      <div className="foto-view" role="dialog" aria-modal="true" aria-label={`Foto de ${fotoView.alt}`}>
        <img src={fotoView.src} alt={fotoView.alt} />
        <p className="foto-name">{fotoView.alt}</p>
        <button type="button" className="foto-close" aria-label="Cerrar foto" onClick={() => setFotoView(null)}>✕</button>
      </div>
    </div>}
  </>;
}
