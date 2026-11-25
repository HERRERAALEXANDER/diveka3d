import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { ProductStatusBadge, SampleBadge } from "@/components/admin/Badges";
import { Photo } from "@/components/Photo";
import { PRODUCT_STATUS_LABEL } from "@/lib/domain/labels";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/domain/types";
import { formatMoney } from "@/lib/links";
import { listCategories, listProductsAdmin } from "@/lib/services/catalog";
import { changeProductStatus } from "./actions";

export const metadata = { title: "Productos" };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; estado?: string; categoria?: string; borrado?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const sp = await searchParams;
  const status = PRODUCT_STATUSES.includes(sp.estado as ProductStatus) ? (sp.estado as ProductStatus) : undefined;
  const [products, categories] = await Promise.all([
    listProductsAdmin({ q: sp.q, status, categoryId: sp.categoria || undefined }),
    listCategories(),
  ]);
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Productos</h1>
          <p className="text-sm text-muted">PRODUCTOS DISPONIBLES: lo que DIVEKA ofrece en el catálogo.</p>
        </div>
        <Link href="/admin/productos/nuevo" className="btn-gold">+ Nuevo producto</Link>
      </div>
      {sp.borrado && <p className="rounded-xl border border-ok/40 bg-ok/10 p-3 text-sm text-ok" role="status">Producto borrado.</p>}
      <form className="card grid gap-3 p-4 sm:grid-cols-[1fr_180px_180px_auto]" role="search">
        <label className="sr-only" htmlFor="q">Buscar</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Buscar por nombre o descripción" className="input" />
        <label className="sr-only" htmlFor="estado">Estado</label>
        <select id="estado" name="estado" defaultValue={status ?? ""} className="input">
          <option value="">Todos los estados</option>
          {PRODUCT_STATUSES.map((s) => <option key={s} value={s}>{PRODUCT_STATUS_LABEL[s].split(" (")[0]}</option>)}
        </select>
        <label className="sr-only" htmlFor="categoria">Categoría</label>
        <select id="categoria" name="categoria" defaultValue={sp.categoria ?? ""} className="input">
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn-outline">Filtrar</button>
      </form>
      {products.length ? (
        <ul className="space-y-3">
          {products.map((p) => (
            <li key={p.id} className="card flex flex-col gap-4 p-3 sm:flex-row sm:items-center">
              <div className="w-20 shrink-0 overflow-hidden rounded-lg"><Photo src={p.cover?.url_sm} alt={p.name} /></div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/productos/${p.id}`} className="font-semibold hover:text-gold-soft">{p.name}</Link>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <ProductStatusBadge s={p.status} />
                  {p.is_sample && <SampleBadge />}
                  {p.is_featured && <span className="text-gold">★ Destacado</span>}
                  <span>{p.category_id ? catName[p.category_id] : "Sin categoría"}</span>
                  <span>{formatMoney(p.price) ?? "Precio a cotizar"}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/productos/${p.id}`} className="btn-outline btn-sm">Editar</Link>
                <form action={changeProductStatus}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="status" value={p.status === "publicado" ? "oculto" : "publicado"} />
                  <button className="btn-ghost btn-sm">{p.status === "publicado" ? "Ocultar" : "Publicar"}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card p-8 text-center text-muted">No hay productos con esos filtros.</p>
      )}
    </div>
  );
}
