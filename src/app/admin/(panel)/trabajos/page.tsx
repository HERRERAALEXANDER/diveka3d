import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { SampleBadge } from "@/components/admin/Badges";
import { Photo } from "@/components/Photo";
import { listWorksAdmin } from "@/lib/services/works";

export const metadata = { title: "Trabajos realizados" };

export default async function WorksAdmin({ searchParams }: { searchParams: Promise<{ borrado?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { borrado } = await searchParams;
  const works = await listWorksAdmin();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Trabajos realizados</h1>
          <p className="text-sm text-muted">TRABAJOS REALIZADOS: ejemplos de portafolio. No son ofertas, salvo que los vincules a un producto.</p>
        </div>
        <Link href="/admin/trabajos/nuevo" className="btn-gold">+ Nuevo trabajo</Link>
      </div>
      {borrado && <p className="rounded-xl border border-ok/40 bg-ok/10 p-3 text-sm text-ok" role="status">Trabajo borrado.</p>}
      {works.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {works.map((w) => (
            <li key={w.id} className="card overflow-hidden">
              <Link href={`/admin/trabajos/${w.id}`}>
                <Photo src={w.cover?.url_sm} alt={w.title} />
                <div className="space-y-1 p-3">
                  <p className="font-semibold">{w.title}</p>
                  <p className="flex flex-wrap gap-2 text-xs text-muted">
                    <span className={w.status === "publicado" ? "text-ok" : "text-danger"}>{w.status === "publicado" ? "Publicado" : "Oculto"}</span>
                    {w.is_sample && <SampleBadge />}
                    {w.linked_product_id && <span className="text-gold-soft">Vinculado a producto</span>}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card p-8 text-center text-muted">Aún no hay trabajos. Sube fotos reales de lo que ya hicieron.</p>
      )}
    </div>
  );
}
