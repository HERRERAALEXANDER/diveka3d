import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderBadge } from "@/components/admin/Badges";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { CopyButton } from "@/components/admin/ui";
import { env } from "@/lib/env";
import { trackingPath } from "@/lib/tracking";
import { Documents } from "@/components/admin/Documents";
import { History } from "@/components/admin/History";
import { OrderForm, OrderStatusForm } from "@/components/admin/OrderForms";
import { ORDER_STATUS_LABEL } from "@/lib/domain/labels";
import { whatsappLink } from "@/lib/links";
import { listProductsAdmin } from "@/lib/services/catalog";
import { ownerOfOrder } from "@/lib/services/documents";
import { getOrderDetail } from "@/lib/services/orders";
import { removeOrder } from "../actions";

export const metadata = { title: "Pedido" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [d, products] = await Promise.all([getOrderDetail(id), listProductsAdmin()]);
  if (!d) notFound();
  const { order, history, quote } = d;
  return (
    <div className="space-y-6">
      <Link href="/admin/pedidos" className="text-sm text-muted hover:text-gold-soft">← Pedidos</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{order.number}</h1>
          <p className="text-muted">{order.customer_name}</p>
        </div>
        <div className="flex items-center gap-3">
          <OrderBadge s={order.status} />
          {order.customer_phone && (
            <a
              href={whatsappLink(order.customer_phone, `Hola ${order.customer_name.split(" ")[0]}, te escribimos de DIVEKA por tu pedido ${order.number}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold btn-sm"
            >
              WhatsApp al cliente
            </a>
          )}
        </div>
      </div>
      <section className="card flex flex-col gap-3 border-gold/40 p-4 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="t-seg">
        <div>
          <h2 id="t-seg" className="font-semibold">Enlace de seguimiento para el cliente</h2>
          <p className="hint">El cliente ve el estado y las etapas de SU pedido. No ve notas internas, montos internos ni datos de otros clientes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={`${env.siteUrl}${trackingPath(order.id)}`} label="Copiar enlace" />
          <a href={trackingPath(order.id)} target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">Ver como cliente ↗</a>
          {order.customer_phone && (
            <a
              href={whatsappLink(order.customer_phone, `Hola ${order.customer_name.split(" ")[0]}, aquí puedes ver el estado de tu pedido ${order.number} en DIVEKA: ${env.siteUrl}${trackingPath(order.id)}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold btn-sm"
            >
              Enviar por WhatsApp
            </a>
          )}
        </div>
      </section>
      {quote && (
        <p className="text-sm text-muted">
          Viene de la cotización <Link href={`/admin/cotizaciones/${quote.id}`} className="font-mono text-gold-soft underline">{quote.code}</Link>
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <OrderForm order={order} products={products} />
          <Documents owner={ownerOfOrder(order)} order={order} />
          <History items={history} labels={ORDER_STATUS_LABEL} />
        </div>
        <div className="space-y-6">
          <OrderStatusForm order={order} />
          <section className="card space-y-3 p-5">
            <h2 className="font-semibold">Eliminar</h2>
            <p className="text-sm text-muted">Borra el pedido y su historial. El enlace de seguimiento del cliente deja de funcionar.</p>
            <DeleteForm id={order.id} action={removeOrder} label="Eliminar pedido" confirm={`¿Eliminar ${order.number} de ${order.customer_name}? No se puede deshacer.`} />
          </section>
        </div>
      </div>
    </div>
  );
}
