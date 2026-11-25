import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { OrderForm } from "@/components/admin/OrderForms";
import { listProductsAdmin } from "@/lib/services/catalog";

export const metadata = { title: "Nuevo pedido" };

export default async function NewOrder() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const products = await listProductsAdmin();
  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/pedidos" className="text-sm text-muted hover:text-gold-soft">← Pedidos</Link>
      <h1 className="font-display text-3xl">Pedido manual</h1>
      <p className="text-sm text-muted">Para pedidos que llegaron por WhatsApp, Marketplace u otro medio. Si viene de una cotización de la web, créalo desde la cotización.</p>
      <OrderForm products={products} />
    </div>
  );
}
