import sharp from "sharp";
import { expect, it } from "vitest";
import SiteOg from "@/app/opengraph-image";
import ProductOg from "@/app/(public)/catalogo/[slug]/opengraph-image";
import { productInputSchema } from "@/lib/domain/validation";
import { createProduct } from "@/lib/services/catalog";
import { addImages } from "@/lib/services/media";
import { freshStore, pngFile } from "./helpers/fixtures";

it("las vistas previas al compartir miden 1200×630 (web y producto)", async () => {
  freshStore();
  const p = await createProduct(productInputSchema.parse({ name: "Producto DEMO", short_description: "Descripción de prueba", price: "15", price_note: "Por docena", availability: "disponible", status: "publicado" }), "a");
  await addImages("product", p.id, [await pngFile()], "a", null);
  for (const [name, res] of [["web", await SiteOg()], ["producto", await ProductOg({ params: Promise.resolve({ slug: p.slug }) })]] as const) {
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.length, name).toBeGreaterThan(5000);
    const m = await sharp(buf).metadata();
    expect([m.width, m.height]).toEqual([1200, 630]);
  }
}, 60000);
