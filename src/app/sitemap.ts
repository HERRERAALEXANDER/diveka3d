import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { listPublishedProducts } from "@/lib/services/catalog";
import { listPublishedWorks } from "@/lib/services/works";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = env.siteUrl;
  const [products, works] = await Promise.all([listPublishedProducts(), listPublishedWorks()]);
  return [
    ...["", "/catalogo", "/trabajos", "/personaliza", "/contacto"].map((p) => ({ url: `${site}${p}`, changeFrequency: "weekly" as const })),
    ...products.map((p) => ({ url: `${site}/catalogo/${p.slug}`, lastModified: p.updated_at })),
    ...works.map((w) => ({ url: `${site}/trabajos/${w.slug}`, lastModified: w.updated_at })),
  ];
}
