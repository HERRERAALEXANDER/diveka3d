import { requireAdmin } from "@/lib/auth/session";
import { HeroVideoForm } from "@/components/admin/HeroVideoForm";
import { CategoriesForm, LogoForm, SamplesForm, SettingsForm } from "@/components/admin/SettingsForms";
import { env } from "@/lib/env";
import { publicUrl } from "@/lib/files";
import { listCategories } from "@/lib/services/catalog";
import { getSettings } from "@/lib/services/settings";
import { getStore } from "@/lib/store";

export const metadata = { title: "Configuración" };

export default async function SettingsPage() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const store = getStore();
  const [settings, categories, sp, sw] = await Promise.all([
    getSettings(),
    listCategories(),
    store.count("products", { is_sample: true }),
    store.count("works", { is_sample: true }),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">Configuración</h1>
      <LogoForm logoUrl={publicUrl(settings.logo_path)} />
      <HeroVideoForm videoUrl={publicUrl(settings.hero_video_path)} />
      <div className="grid gap-6 xl:grid-cols-2">
        <SettingsForm s={settings} />
        <div className="space-y-6">
          <CategoriesForm categories={categories} />
          <SamplesForm count={sp + sw} />
          <section className="card space-y-2 p-5 text-sm">
            <h2 className="font-semibold">Estado técnico</h2>
            <p>Datos guardados en: <strong className="text-gold-soft">{env.backend === "supabase" ? "Supabase (nube)" : "esta computadora (modo local)"}</strong></p>
            <p>Buscadores (Google): <strong className="text-gold-soft">{env.indexing ? "permitido" : "bloqueado hasta autorizar la publicación"}</strong></p>
          </section>
        </div>
      </div>
    </div>
  );
}
