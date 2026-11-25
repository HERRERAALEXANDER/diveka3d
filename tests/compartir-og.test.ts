import sharp from "sharp";
import { expect, it } from "vitest";
import SiteOg from "@/app/opengraph-image";
import ProductOg from "@/app/(public)/catalogo/[slug]/opengraph-image";
import { productInputSchema } from "@/lib/domain/validation";
import { createProduct } from "@/lib/services/catalog";
import { addImages } from "@/lib/services/media";
import { setLogo } from "@/lib/services/settings";
import { freshStore, pngFile } from "./helpers/fixtures";

it("las vistas previas al compartir miden 1200×630 (web y producto)", async () => {
  freshStore();
  const logo = await sharp({ create: { width: 500, height: 500, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: { create: { width: 400, height: 240, channels: 4, background: "#c9a646" } }, top: 100, left: 50 }]).png().toBuffer();
  await setLogo(logo, "a");
  const p = await createProduct(productInputSchema.parse({ name: "Producto DEMO", short_description: "Descripción de prueba", price: "15", price_note: "Por docena", availability: "disponible", status: "publicado" }), "a");
  await addImages("product", p.id, [await pngFile()], "a", null);
  for (const [name, res] of [["web", await SiteOg()], ["producto", await ProductOg({ params: Promise.resolve({ slug: p.slug }) })]] as const) {
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.length, name).toBeGreaterThan(5000);
    const m = await sharp(buf).metadata();
    expect([m.width, m.height]).toEqual([1200, 630]);
  }
}, 60000);
