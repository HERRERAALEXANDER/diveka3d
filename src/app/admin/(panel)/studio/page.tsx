import { requireAdmin } from "@/lib/auth/session";
import { StudioLinks } from "@/components/admin/StudioLinks";
import { getSettings, STUDIO_TOOLS } from "@/lib/services/settings";

export const metadata = { title: "DIVEKA Studio" };

/** Accesos a las 5 herramientas externas de creación de imágenes. */
export default async function StudioPage() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const s = await getSettings();
  const links = (s.studio_links && typeof s.studio_links === "object" ? s.studio_links : {}) as Record<string, string>;
  return (
    <div className="space-y-6">
      <div>
        <h1>DIVEKA Studio</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted">
          Accesos a las herramientas de creación de imágenes. Pulsa <strong className="text-white">Copiar enlace</strong> para pegarlo donde lo necesites, o <strong className="text-white">Abrir</strong> para ir directo.
        </p>
      </div>
      <StudioLinks tools={STUDIO_TOOLS.map((t) => ({ ...t }))} links={links} />
    </div>
  );
}
