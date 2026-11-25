import "server-only";
import sharp from "sharp";
import { getFiles } from "@/lib/files";

/** Zona visible del logo (sin el borde transparente que trae el archivo). El archivo NO se modifica. */
export type LogoBox = { fullW: number; fullH: number; left: number; top: number; w: number; h: number };

const cache = new Map<string, LogoBox | null>();

export async function getLogoBox(key: string | null): Promise<LogoBox | null> {
  if (!key) return null;
  if (cache.has(key)) return cache.get(key)!;
  let box: LogoBox | null = null;
  try {
    const file = await getFiles().get("public-media", key);
    if (file) {
      const meta = await sharp(file.data).metadata();
      const { info } = await sharp(file.data).trim({ threshold: 10 }).toBuffer({ resolveWithObject: true });
      const fullW = meta.width ?? info.width;
      const fullH = meta.height ?? info.height;
      const left = Math.abs(info.trimOffsetLeft ?? 0);
      const top = Math.abs(info.trimOffsetTop ?? 0);
      // Solo se usa si de verdad hay borde vacío que quitar.
      if (info.width < fullW * 0.97 || info.height < fullH * 0.97) box = { fullW, fullH, left, top, w: info.width, h: info.height };
    }
  } catch (e) {
    console.warn("[logo] no se pudo medir el borde", e instanceof Error ? e.message : e);
  }
  cache.set(key, box);
  return box;
}
