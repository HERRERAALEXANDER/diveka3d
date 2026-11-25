import "server-only";
import sharp from "sharp";

/** Fondos de la cotización con los mismos colores de la web: carbono (#07080a), oro cepillado (--oro) y capas de impresión. */
const ORO = `<linearGradient id="oro" x1="0" x2="1" y1="0" y2="0.18"><stop offset="0" stop-color="#b98a2e"/><stop offset=".24" stop-color="#d4af37"/><stop offset=".47" stop-color="#f3e5ab"/><stop offset=".62" stop-color="#dcbc55"/><stop offset="1" stop-color="#b98a2e"/></linearGradient>`;
const TRAMA = `<pattern id="trama" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M-2 2 2-2M0 10 10 0M8 12l4-4" stroke="#fff" stroke-opacity=".035" stroke-width="2"/><path d="M-2 8l4 4M0 0l10 10M8-2l4 4" stroke="#000" stroke-opacity=".35" stroke-width="2"/></pattern>`;

const svg = (w: number, h: number, body: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${ORO}${TRAMA}<radialGradient id="luz"><stop offset="0" stop-color="#d4af37" stop-opacity=".3"/><stop offset="1" stop-color="#d4af37" stop-opacity="0"/></radialGradient></defs>${body}</svg>`))
    .jpeg({ quality: 90, chromaSubsampling: "4:4:4" })
    .toBuffer();

const carbono = (w: number, h: number) => `<rect width="${w}" height="${h}" fill="#0a0b0e"/><rect width="${w}" height="${h}" fill="url(#trama)"/>`;
// Curvas de nivel: las mismas capas que deja una impresora 3D.
const capas = (cx: number, cy: number, n: number) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${90 + i * 34}" ry="${34 + i * 17}" fill="none" stroke="#d4af37" stroke-opacity="${(0.2 - i * 0.011).toFixed(3)}" stroke-width="1.6"/>`).join("");

const fijos = () =>
  Promise.all([
    svg(1200, 216, `${carbono(1200, 216)}<ellipse cx="930" cy="200" rx="520" ry="230" fill="url(#luz)"/>${capas(960, 236, 16)}`),
    svg(1200, 100, `${carbono(1200, 100)}<ellipse cx="1000" cy="0" rx="420" ry="110" fill="url(#luz)"/>`),
    svg(880, 80, `<rect width="880" height="80" fill="url(#oro)"/>`),
  ]);
let cache: ReturnType<typeof fijos> | undefined;

// Pasa cualquier color a su brillo y lo tiñe de oro.
const DORAR = [0.86, 0.7, 0.3].map((k) => [0.3 * k, 0.59 * k, 0.11 * k]) as [[number, number, number], [number, number, number], [number, number, number]];

export async function arte(logo: Buffer | null) {
  const [cabecera, pie, oro] = await (cache ??= fijos());
  if (!logo) return { cabecera, pie, oro, logo: null, marca: null };
  try {
    // Se aclara igual que en la web (Logo.tsx): sobre negro, el original se ve apagado. El archivo no cambia.
    const claro = await sharp(logo).modulate({ brightness: 1.5, saturation: 0.9 }).png().toBuffer();
    const base = await sharp(logo).linear(0.6, 95).png().toBuffer();
    const marca = await sharp(base).recomb(DORAR).png().toBuffer();
    return { cabecera, pie, oro, logo: claro, marca };
  } catch (e) {
    console.error("[cotización] logo no disponible", e); // un logo dañado no debe impedir cotizar
    return { cabecera, pie, oro, logo: null, marca: null };
  }
}
