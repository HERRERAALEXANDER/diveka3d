import sharp from "sharp";
import { getFiles } from "@/lib/files";
import { getSettings } from "@/lib/services/settings";

/**
 * Ícono de la web para "Agregar a pantalla de inicio" (celular): el logo OFICIAL sin modificar,
 * centrado sobre fondo negro carbón. Tamaños: 180 (iPhone), 192 y 512 (Android).
 */
const SIZES = new Set([180, 192, 512]);

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new Response("No encontrado", { status: 404 });
  const s = await getSettings();
  const file = s.logo_path ? await getFiles().get("public-media", s.logo_path).catch(() => null) : null;
  const bg = { r: 16, g: 17, b: 20, alpha: 1 };
  let png: Buffer;
  if (file) {
    const inner = Math.round(size * 0.82);
    const logo = await sharp(await sharp(file.data).trim({ threshold: 10 }).toBuffer())
      .resize({ width: inner, height: inner, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    png = await sharp({ create: { width: size, height: size, channels: 4, background: bg } }).composite([{ input: logo, gravity: "centre" }]).png().toBuffer();
  } else {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><rect width="32" height="32" fill="#101114"/><path d="M16 5 27 16 16 27 5 16Z" fill="none" stroke="#D8AE60" stroke-width="2.5"/></svg>`;
    png = await sharp(Buffer.from(svg)).png().toBuffer();
  }
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
}
