import "server-only";
import sharp from "sharp";
import { getFiles } from "@/lib/files";

/**
 * Imágenes para COMPARTIR (vista previa en WhatsApp, Facebook, Instagram…).
 * Se arman con datos reales: logo oficial (sin modificar), foto del producto, nombre y precio solo si está registrado.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const BRAND = { charcoal: "#101114", gold: "#D8AE60", white: "#FFFFFF", muted: "#a9abb2", graphite: "#25272B" };

/** Lee una imagen del almacenamiento público y la convierte a PNG (el generador no lee WebP). */
export async function pngDataUrl(key: string | null | undefined, opts: { max?: number; trim?: boolean } = {}): Promise<string | null> {
  if (!key) return null;
  try {
    const file = await getFiles().get("public-media", key);
    if (!file) return null;
    let img = sharp(file.data);
    if (opts.trim) img = sharp(await img.trim({ threshold: 10 }).toBuffer());
    const png = await img.resize({ width: opts.max ?? 900, height: opts.max ?? 900, fit: "inside", withoutEnlargement: true }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch (e) {
    console.warn("[og] imagen no disponible", e instanceof Error ? e.message : e);
    return null;
  }
}

export function Wordmark({ logo, height = 120 }: { logo: string | null; height?: number }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" style={{ height, objectFit: "contain" }} />;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", color: BRAND.white }}>
      <div style={{ fontSize: 56, fontWeight: 700, letterSpacing: 4 }}>DIVEKA</div>
      <div style={{ fontSize: 20, letterSpacing: 10, color: BRAND.gold }}>IMPRESIONES 3D</div>
    </div>
  );
}
