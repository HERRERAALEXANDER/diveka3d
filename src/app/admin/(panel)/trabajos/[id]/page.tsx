import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { ImageManager } from "@/components/admin/ImageManager";
import { WorkForm } from "@/components/admin/WorkForm";
import { listCategories, listProductsAdmin } from "@/lib/services/catalog";
import { listMedia } from "@/lib/services/media";
import { getWork } from "@/lib/services/works";
import { removeWork } from "../actions";

export const metadata = { title: "Editar trabajo" };

export default async function EditWork({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ creado?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { id } = await params;
  const { creado } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const work = await getWork(id);
  if (!work) notFound();
  const [categories, products, images] = await Promise.all([listCategories(), listProductsAdmin(), listMedia("work", id)]);
  return (
    <div className="space-y-6">
      <Link href="/admin/trabajos" className="text-sm text-muted hover:text-gold-soft">← Trabajos realizados</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">{work.title}</h1>
        {work.status === "publicado" && <Link href={`/trabajos/${work.slug}`} target="_blank" className="btn-ghost btn-sm">Ver en la web ↗</Link>}
      </div>
      {creado && <p className="rounded-xl border border-ok/40 bg-ok/10 p-3 text-sm text-ok" role="status">Trabajo creado. Ahora sube sus fotos.</p>}
      <ImageManager ownerType="work" ownerId={work.id} images={images} />
      <WorkForm work={work} categories={categories} products={products} />
      <section className="card space-y-3 border-danger/30 p-5">
        <h2 className="font-semibold">Borrar trabajo</h2>
        <DeleteForm id={work.id} action={removeWork} label="Borrar definitivamente" confirm={`¿Borrar "${work.title}" y sus fotos?`} />
      </section>
    </div>
  );
}
