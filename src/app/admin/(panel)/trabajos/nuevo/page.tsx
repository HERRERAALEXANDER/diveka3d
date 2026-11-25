import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { WorkForm } from "@/components/admin/WorkForm";
import { listCategories, listProductsAdmin } from "@/lib/services/catalog";

export const metadata = { title: "Nuevo trabajo" };

export default async function NewWork() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const [categories, products] = await Promise.all([listCategories(), listProductsAdmin()]);
  return (
    <div className="space-y-6">
      <Link href="/admin/trabajos" className="text-sm text-muted hover:text-gold-soft">← Trabajos realizados</Link>
      <h1 className="font-display text-3xl">Nuevo trabajo realizado</h1>
      <p className="text-sm text-muted">Primero guarda los datos; después podrás subir las fotos.</p>
      <WorkForm categories={categories} products={products} />
    </div>
  );
}
