import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductStatusBadge, SampleBadge } from "@/components/admin/Badges";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { ImageManager } from "@/components/admin/ImageManager";
import { ProductForm } from "@/components/admin/ProductForm";
import { getProduct, listCategories } from "@/lib/services/catalog";
import { listMedia } from "@/lib/services/media";
import { changeProductStatus, removeProduct } from "../actions";

export const metadata = { title: "Editar producto" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ creado?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { id } = await params;
  const { creado } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const product = await getProduct(id);
  if (!product) notFound();
  const [categories, images] = await Promise.all([listCategories(), listMedia("product", id)]);
  return (
    <div className="space-y-6">
      <Link href="/admin/productos" className="text-sm text-muted hover:text-gold-soft">← Productos</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-3xl">{product.name}</h1>
          <div className="flex items-center gap-2">
            <ProductStatusBadge s={product.status} />
            {product.is_sample && <SampleBadge />}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {product.status === "publicado" && <Link href={`/catalogo/${product.slug}`} target="_blank" className="btn-ghost btn-sm">Ver en la web ↗</Link>}
          <form action={changeProductStatus}>
            <input type="hidden" name="id" value={product.id} />
            <input type="hidden" name="status" value={product.status === "publicado" ? "oculto" : "publicado"} />
            <button className="btn-outline btn-sm">{product.status === "publicado" ? "Ocultar de la web" : "Publicar en la web"}</button>
          </form>
        </div>
      </div>
      {creado && <p className="rounded-xl border border-ok/40 bg-ok/10 p-3 text-sm text-ok" role="status">Producto creado. Ahora sube sus fotos.</p>}
      <ImageManager ownerType="product" ownerId={product.id} images={images} />
      <ProductForm product={product} categories={categories} />
      <section className="card space-y-3 border-danger/30 p-5">
        <h2 className="font-semibold">Borrar producto</h2>
        <p className="text-sm text-muted">Si el producto tiene cotizaciones o pedidos no se puede borrar (se conserva el historial): usa “Ocultar”.</p>
        <DeleteForm id={product.id} action={removeProduct} label="Borrar definitivamente" confirm={`¿Borrar "${product.name}" y sus fotos? No se puede deshacer.`} />
      </section>
    </div>
  );
}
