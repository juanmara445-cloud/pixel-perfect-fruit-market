import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchCatalog, uploadPhoto } from "@/lib/catalog";
import { priceLabel } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Panel · Frutas de mi pueblo" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

type Kind = "products" | "offers";
type Row = { id?: string; emoji: string; nombre: string; descripcion: string; precio: string; antes: string; unidad: string; etiqueta: string; tags: string; foto_url: string | null; orden: number };
const input = "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-base";

/* Botón grande para elegir una foto del móvil o del ordenador. */
function PhotoButton({ label, text, busy, onPick }: { label: string; text: string; busy: boolean; onPick: (f: File) => void }) {
  return (
    <label className={`btn hot cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring ${busy ? "opacity-60 pointer-events-none" : ""}`}>
      {busy ? "Subiendo…" : text}
      <input className="sr-only" type="file" accept="image/*" aria-label={label} disabled={busy}
        onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPick(f); }} />
    </label>
  );
}

function AdminPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const role = useQuery({ queryKey: ["is-admin"], queryFn: async () => {
    const { data: u } = await supabase.auth.getUser();
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", u.user?.id ?? "").eq("role", "admin").maybeSingle();
    return { admin: !!data, email: u.user?.email ?? "" };
  } });
  const catalog = useQuery({ queryKey: ["catalog"], queryFn: fetchCatalog });
  const [tab, setTab] = useState<Kind>("products");
  const [editing, setEditing] = useState<Row | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  async function signOut() {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (role.isPending) return <p className="p-8">Cargando…</p>;
  if (!role.data?.admin) return (
    <div className="max-w-md mx-auto p-8 space-y-4">
      <h1 className="font-display text-2xl">Sin permiso</h1>
      <p>La cuenta {role.data?.email} no es la del dueño de la tienda.</p>
      <button className="btn alt" onClick={signOut}>Salir</button>
    </div>
  );

  const list = tab === "products" ? catalog.data?.productos ?? [] : catalog.data?.ofertas ?? [];
  const nextOrden = list.length + 1;
  const blank: Row = { emoji: "🍎", nombre: "", descripcion: "", precio: "", antes: "", unidad: "kg", etiqueta: "Oferta", tags: "", foto_url: null, orden: nextOrden };

  async function remove(id: string, nombre: string) {
    if (!confirm(`¿Borrar «${nombre}»?`)) return;
    const { error } = await supabase.from(tab).delete().eq("id", id);
    if (error) return alert("No se pudo borrar.");
    qc.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function quickPhoto(id: string, f: File) {
    setUploading(id);
    try {
      const url = await uploadPhoto(f);
      const { error } = await supabase.from(tab).update({ foto_url: url }).eq("id", id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["catalog"] });
    } catch { alert("No se pudo subir la foto. Tiene que ser una imagen de 10 MB como máximo."); }
    setUploading(null);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Panel de la tienda</h1>
        <div className="flex gap-2"><Link to="/" className="btn alt">Ver la web</Link><button className="btn alt" onClick={signOut}>Salir</button></div>
      </header>
      <div className="flex gap-2" role="tablist">
        {(["products", "offers"] as Kind[]).map(k => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "btn" : "btn alt"} onClick={() => { setTab(k); setEditing(null); }}>
            {k === "products" ? "Productos" : "Ofertas del día"}
          </button>
        ))}
      </div>

      {editing ? <Editor kind={tab} row={editing} onDone={() => { setEditing(null); qc.invalidateQueries({ queryKey: ["catalog"] }); }} /> : (
        <>
          <button className="btn hot" onClick={() => setEditing(blank)}>{tab === "products" ? "+ Añadir producto" : "+ Añadir oferta"}</button>
          {catalog.isPending ? <p>Cargando…</p> : (
            <ul className="space-y-3">
              {list.map((it, idx) => (
                <li key={it.id} className="grid grid-cols-[56px_minmax(0,1fr)] sm:grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-3">
                  {it.foto ? <img src={it.foto} alt="" className="h-14 w-14 rounded-lg object-cover" /> : <span className="text-4xl text-center" aria-hidden="true">{it.e}</span>}
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{it.nombre}</p>
                    <p className="text-sm text-price">{priceLabel(it.precio, it.unidad)}{"antes" in it && it.antes != null ? ` (antes ${priceLabel(it.antes, it.unidad)})` : ""}</p>
                  </div>
                  <div className="col-span-2 sm:col-span-1 flex flex-wrap gap-2">
                    <PhotoButton label={`Subir foto de ${it.nombre}`} text={it.foto ? "📷 Cambiar foto" : "📷 Subir foto"} busy={uploading === it.id} onPick={f => quickPhoto(it.id, f)} />
                    <button className="btn alt" onClick={() => setEditing({
                      id: it.id, emoji: it.e, nombre: it.nombre, descripcion: it.desc, precio: String(it.precio).replace(".", ","),
                      antes: "antes" in it && it.antes != null ? String(it.antes).replace(".", ",") : "", unidad: it.unidad,
                      etiqueta: "etiqueta" in it ? it.etiqueta : "Oferta", tags: "tags" in it ? it.tags : "", foto_url: it.foto, orden: idx + 1,
                    })}>Editar</button>
                    <button className="btn alt" aria-label={`Borrar ${it.nombre}`} onClick={() => remove(it.id, it.nombre)}>🗑</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

const num = (t: string) => { const n = parseFloat(t.replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };

function Editor({ kind, row, onDone }: { kind: Kind; row: Row; onDone: () => void }) {
  const [r, setR] = useState(row);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = (k: keyof Row, v: string | null) => setR(x => ({ ...x, [k]: v }));

  const [uploading, setUploading] = useState(false);
  async function onFile(f: File) {
    setUploading(true); setErr("");
    try { set("foto_url", await uploadPhoto(f)); } catch { setErr("No se pudo subir la foto. Tiene que ser una imagen de 10 MB como máximo."); }
    setUploading(false);
  }

  async function save() {
    const precio = num(r.precio);
    if (!r.nombre.trim()) return setErr("Escribe el nombre.");
    if (precio == null) return setErr("Escribe un precio válido, por ejemplo 2,50.");
    const antes = r.antes.trim() ? num(r.antes) : null;
    if (r.antes.trim() && antes == null) return setErr("El precio de antes no es válido.");
    const base = { emoji: r.emoji || "🍎", nombre: r.nombre.trim(), descripcion: r.descripcion.trim(), precio, unidad: r.unidad.trim(), foto_url: r.foto_url, orden: r.orden };
    setBusy(true); setErr("");
    const res = kind === "products"
      ? (r.id ? await supabase.from("products").update({ ...base, tags: r.tags }).eq("id", r.id) : await supabase.from("products").insert({ ...base, tags: r.tags }))
      : (r.id ? await supabase.from("offers").update({ ...base, antes, etiqueta: r.etiqueta || "Oferta" }).eq("id", r.id) : await supabase.from("offers").insert({ ...base, antes, etiqueta: r.etiqueta || "Oferta" }));
    setBusy(false);
    if (res.error) return setErr("No se pudo guardar. Inténtalo de nuevo.");
    onDone();
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-display text-2xl">{r.id ? "Editar" : "Nuevo"} {kind === "products" ? "producto" : "oferta"}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">Nombre<input className={input} value={r.nombre} onChange={e => set("nombre", e.target.value)} /></label>
        <label className="block text-sm">Emoji (si no hay foto)<input className={input} value={r.emoji} onChange={e => set("emoji", e.target.value)} /></label>
        <label className="block text-sm sm:col-span-2">Descripción<input className={input} value={r.descripcion} onChange={e => set("descripcion", e.target.value)} /></label>
        <label className="block text-sm">Precio (€)<input className={input} inputMode="decimal" placeholder="2,50" value={r.precio} onChange={e => set("precio", e.target.value)} /></label>
        <label className="block text-sm">Se vende por
          <select className={input} value={r.unidad} onChange={e => set("unidad", e.target.value)}>
            <option value="kg">Kilo (€/kg)</option><option value="">Unidad o pieza (€)</option>
          </select>
        </label>
        {kind === "offers" && <>
          <label className="block text-sm">Precio de antes (€, opcional)<input className={input} inputMode="decimal" value={r.antes} onChange={e => set("antes", e.target.value)} /></label>
          <label className="block text-sm">Etiqueta<input className={input} placeholder="Oferta, Solo hoy…" value={r.etiqueta} onChange={e => set("etiqueta", e.target.value)} /></label>
        </>}
        {kind === "products" && <label className="block text-sm sm:col-span-2">Palabras para el buscador<input className={input} placeholder="fruta verano" value={r.tags} onChange={e => set("tags", e.target.value)} /></label>}
        <label className="block text-sm">Posición en la lista<input className={input} type="number" min={0} value={r.orden} onChange={e => setR(x => ({ ...x, orden: Number(e.target.value) || 0 }))} /></label>
      </div>
      <div className="space-y-2">
        <p className="text-sm">{kind === "products" ? "Foto del producto" : "Foto de la oferta"}</p>
        <div className="flex flex-wrap items-center gap-3">
          {r.foto_url
            ? <img src={r.foto_url} alt="" className="h-24 w-24 rounded-lg object-cover" />
            : <span className="grid h-24 w-24 place-items-center rounded-lg border border-dashed border-border text-4xl" aria-hidden="true">{r.emoji || "🍎"}</span>}
          <PhotoButton label="Subir foto" text={r.foto_url ? "📷 Cambiar foto" : "📷 Subir foto"} busy={uploading} onPick={onFile} />
          {r.foto_url && <button className="btn alt" onClick={() => set("foto_url", null)}>Quitar foto</button>}
        </div>
        <p className="text-sm text-muted-foreground">Elige una foto del móvil o del ordenador. Si no pones foto, se verá el emoji.</p>
      </div>
      {err && <p role="alert" className="text-destructive text-sm">{err}</p>}
      <div className="flex gap-2">
        <button className="btn" disabled={busy || uploading} onClick={save}>{busy ? "Guardando…" : "Guardar"}</button>
        <button className="btn alt" disabled={busy} onClick={onDone}>Cancelar</button>
      </div>
    </div>
  );
}
