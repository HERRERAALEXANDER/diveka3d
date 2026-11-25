import "server-only";
import { cache } from "react";
import { env } from "@/lib/env";
import { listCategories } from "@/lib/services/catalog";
import { getSettings } from "@/lib/services/settings";

/** Datos comunes de la web pública (se leen una vez por petición). */
export const getPublicContext = cache(async () => {
  const [settings, categories] = await Promise.all([getSettings(), listCategories(true)]);
  return {
    settings,
    categories,
    siteUrl: env.siteUrl,
    isLocal: env.backend === "local",
  };
});
