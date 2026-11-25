import "server-only";
import sharp, { type Metadata } from "sharp";

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_FORMATS = ["jpeg", "png", "webp"];

export class ImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageError";
  }
}

/**
 * Revisa el CONTENIDO real del archivo (no solo el nombre) y prepara dos tamaños en WebP:
 * grande (para la ficha) y pequeño (para listas). Quita los metadatos de la cámara (incluida la
 * ubicación GPS) y respeta la orientación. Así se ahorra espacio del plan gratuito de Supabase.
 */
export async function processImage(
  input: Buffer,
  opts: { maxBytes: number; lg?: number; sm?: number; quality?: number },
) {
  if (input.length === 0) throw new ImageError("El archivo está vacío.");
  if (input.length > opts.maxBytes) {
    throw new ImageError(`La foto pesa más de ${Math.round(opts.maxBytes / 1024 / 1024)} MB.`);
  }
  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: 50_000_000 }).metadata();
  } catch {
    throw new ImageError("El archivo no es una imagen válida.");
  }
  if (!meta.format || !ALLOWED_FORMATS.includes(meta.format)) {
    throw new ImageError("Formato no permitido. Usa fotos JPG, PNG o WebP.");
  }
  const quality = opts.quality ?? 80;
  const base = () => sharp(input, { limitInputPixels: 50_000_000 }).rotate();
  const lgSize = opts.lg ?? 1600;
  const { data: lg, info } = await base()
    .resize({ width: lgSize, height: lgSize, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer({ resolveWithObject: true });
  const sm = await base()
    .resize({ width: opts.sm ?? 640, height: opts.sm ?? 640, fit: "inside", withoutEnlargement: true })
    .webp({ quality: quality - 5 })
    .toBuffer();
  return { lg, sm, width: info.width, height: info.height };
}

/** El logo se guarda SIN modificar: solo se comprueba que sea una imagen real y su peso. */
export async function validateLogo(input: Buffer) {
  if (input.length > 3 * 1024 * 1024) throw new ImageError("El logo pesa más de 3 MB.");
  let meta: Metadata;
  try {
    meta = await sharp(input).metadata();
  } catch {
    throw new ImageError("El archivo no es una imagen válida.");
  }
  if (!meta.format || !ALLOWED_FORMATS.includes(meta.format)) {
    throw new ImageError("El logo debe ser PNG, JPG o WebP (ideal: PNG con fondo transparente).");
  }
  const ext = meta.format === "jpeg" ? "jpg" : meta.format;
  return { ext, contentType: `image/${meta.format}` };
}
