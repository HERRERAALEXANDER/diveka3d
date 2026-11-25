import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  // Hasta que el propietario autorice la publicación (SITE_INDEXING=true), se bloquea todo.
  if (process.env.SITE_INDEXING !== "true") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/seguimiento/"] }],
    sitemap: `${site}/sitemap.xml`,
  };
}
