import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { ProductForm } from "@/components/admin/ProductForm";
import { listCategories } from "@/lib/services/catalog";

export const metadata = { title: "Nuevo producto" };

export default async function NewProduct() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const categories = await listCategories();
  return (
    <div className="space-y-6">
      <Link href="/admin/productos" className="text-sm text-muted hover:text-gold-soft">← Productos</Link>
      <h1 className="font-display text-3xl">Nuevo producto</h1>
      <p className="text-sm text-muted">Primero guarda los datos; después podrás subir las fotos.</p>
      <ProductForm categories={categories} />
    </div>
  );
}
