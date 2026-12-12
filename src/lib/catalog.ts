import { supabase } from "@/integrations/supabase/client";
import { defaultOffers, defaultProducts, type CatalogOffer, type CatalogProduct } from "@/lib/shop";

export const PHOTO_BUCKET = "product-photos";

export async function fetchCatalog(): Promise<{ productos: CatalogProduct[]; ofertas: CatalogOffer[] }> {
  try {
    const [p, o] = await Promise.all([
      supabase.from("products").select("*").order("orden").order("created_at"),
      supabase.from("offers").select("*").order("orden").order("created_at"),
    ]);
    if (p.error || o.error) throw p.error ?? o.error;
    return {
      productos: p.data.map(r => ({ id: r.id, e: r.emoji, nombre: r.nombre, desc: r.descripcion, precio: Number(r.precio), unidad: r.unidad, tags: r.tags, foto: r.foto_url })),
      ofertas: o.data.map(r => ({ id: r.id, e: r.emoji, nombre: r.nombre, desc: r.descripcion, precio: Number(r.precio), antes: r.antes == null ? null : Number(r.antes), unidad: r.unidad, etiqueta: r.etiqueta, foto: r.foto_url })),
    };
  } catch (e) {
    console.error("No se pudo cargar el catálogo", e);
    return { productos: defaultProducts, ofertas: defaultOffers };
  }
}

/* Las fotos de móvil pueden superar el límite del bucket: se reducen a 1600 px y JPEG antes de subir. */
async function toUploadable(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 4 * 1024 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1) { bmp.close(); return file; }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, "image/jpeg", 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch { return file; }
}

/* Sube una foto (bucket privado) y devuelve un enlace firmado de larga duración para mostrarla en la tienda. */
export async function uploadPhoto(file: File): Promise<string> {
  file = await toUploadable(file);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (up.error) throw up.error;
  const signed = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365 * 20);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}
