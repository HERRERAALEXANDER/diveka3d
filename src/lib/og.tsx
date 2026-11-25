import "server-only";
import sharp from "sharp";
import { getFiles } from "@/lib/files";
import { logoPng } from "@/lib/marca";

/**
 * Imágenes para COMPARTIR (vista previa en WhatsApp, Facebook, Instagram…).
 * Se arman con datos reales: logo, foto del producto, nombre y precio solo si está registrado.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const BRAND = { charcoal: "#101114", gold: "#D8AE60", white: "#FFFFFF", muted: "#a9abb2", graphite: "#25272B" };

/** Lee una imagen del almacenamiento público y la convierte a PNG (el generador no lee WebP). */
export async function pngDataUrl(key: string | null | undefined, opts: { max?: number } = {}): Promise<string | null> {
  if (!key) return null;
  try {
    const file = await getFiles().get("public-media", key);
    if (!file) return null;
    const png = await sharp(file.data).resize({ width: opts.max ?? 900, height: opts.max ?? 900, fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch (e) {
    console.warn("[og] imagen no disponible", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function Wordmark({ variante, height }: { variante: "horizontal" | "completo"; height: number }) {
  const png = await logoPng(variante);
  const { width = 1, height: alto = 1 } = await sharp(png).metadata();
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`data:image/png;base64,${png.toString("base64")}`} alt="" width={Math.round((width * height) / alto)} height={height} />;
}
