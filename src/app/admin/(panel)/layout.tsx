import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/Logo";
import { publicUrl } from "@/lib/files";
import { getLogoBox } from "@/lib/logo-box";
import { getSettings } from "@/lib/services/settings";
import { requireAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getStore } from "@/lib/store";
import { logout } from "./configuracion/actions";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel DIVEKA" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin(); // segunda barrera: cada página privada verifica al administrador
  const store = getStore();
  const settings = await getSettings();
  const [newQuotes, samples, logoBox] = await Promise.all([
    store.count("quotes", { status: "nueva" }),
    store.count("products", { is_sample: true }).then(async (n) => n + (await store.count("works", { is_sample: true }))),
    getLogoBox(settings.logo_path),
  ]);
  return (
    <div className="admin-shell">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent" aria-hidden />
        <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link href="/admin" className="flex items-center gap-3" aria-label="Panel de DIVEKA, ir al resumen">
            <Logo url={publicUrl(settings.logo_path)} box={logoBox} size="sm" />
            <span className="rounded-full border border-gold/50 bg-gold/10 px-2.5 py-0.5 text-xs font-semibold tracking-wider text-gold-soft uppercase">Panel</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted md:inline">{admin.email}</span>
            <Link href="/" target="_blank" className="btn-outline btn-sm hidden sm:inline-flex">Ver web ↗</Link>
            <form action={logout}>
              <button className="btn-outline btn-sm" title={admin.email}>Salir</button>
            </form>
            <div className="lg:hidden"><AdminNav newQuotes={newQuotes} /></div>
          </div>
        </div>
      </header>
      {env.backend === "local" && (
        <p className="bg-gold-deep/25 px-4 py-1.5 text-center text-xs text-gold-soft">
          Modo de desarrollo local: los datos se guardan solo en esta computadora (carpeta .data).
        </p>
      )}
      {samples > 0 && (
        <p className="border-b border-gold/30 bg-gold/10 px-4 py-2 text-center text-xs text-gold-soft">
          Hay {samples} datos de EJEMPLO (no reales). Bórralos en{" "}
          <Link href="/admin/configuracion#ejemplos" className="underline">Configuración</Link> antes de publicar la web.
        </p>
      )}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <AdminNav newQuotes={newQuotes} />
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
