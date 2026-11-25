import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** Logo en PNG para el PDF y las imágenes al compartir, que no leen WebP. Los archivos viajan con el servidor (next.config.ts). */
export async function logoPng(variante: "horizontal" | "completo"): Promise<Buffer> {
  return sharp(await fs.readFile(path.join(process.cwd(), "src/assets/marca", `${variante}.webp`))).png().toBuffer();
}
