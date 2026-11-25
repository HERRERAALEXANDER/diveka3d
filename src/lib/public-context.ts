import "server-only";
import { cache } from "react";
import { env } from "@/lib/env";
import { publicUrl } from "@/lib/files";
import { getLogoBox } from "@/lib/logo-box";
import { listCategories } from "@/lib/services/catalog";
import { getSettings } from "@/lib/services/settings";

/** Datos comunes de la web pública (se leen una vez por petición). */
export const getPublicContext = cache(async () => {
  const [settings, categories] = await Promise.all([getSettings(), listCategories(true)]);
  const logoBox = await getLogoBox(settings.logo_path);
  return {
    settings,
    logoBox,
    categories,
    logoUrl: publicUrl(settings.logo_path),
    siteUrl: env.siteUrl,
    isLocal: env.backend === "local",
  };
});
