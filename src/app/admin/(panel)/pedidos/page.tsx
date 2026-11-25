import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { fmtDate, OrderBadge } from "@/components/admin/Badges";
import { ORDER_IN_PRODUCTION, ORDER_PENDING, ORDER_STATUS_LABEL } from "@/lib/domain/labels";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/domain/types";
import { formatMoney } from "@/lib/links";
import { listOrders } from "@/lib/services/orders";

export const metadata = { title: "Pedidos" };

const GROUPS: Record<string, { label: string; statuses?: OrderStatus[] }> = {
  activos: { label: "Activos", statuses: ORDER_STATUSES.filter((s) => s !== "entregado" && s !== "cancelado") },
  pendientes: { label: "Pendientes", statuses: ORDER_PENDING },
  fabricacion: { label: "En fabricación", statuses: ORDER_IN_PRODUCTION },
  listos: { label: "Listos para entregar", statuses: ["listo"] },
  cerrados: { label: "Entregados y cancelados", statuses: ["entregado", "cancelado"] },
  todos: { label: "Todos" },
};

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ grupo?: string; q?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const sp = await searchParams;
  const g = GROUPS[sp.grupo ?? "activos"] ? (sp.grupo ?? "activos") : "activos";
  const orders = await listOrders({ statuses: GROUPS[g].statuses, q: sp.q });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Pedidos</h1>
        <Link href="/admin/pedidos/nuevo" className="btn-gold">+ Pedido manual</Link>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Filtrar">
        {Object.entries(GROUPS).map(([k, v]) => (
          <Link key={k} href={`/admin/pedidos?grupo=${k}`} className={`btn-sm ${g === k ? "btn-gold" : "btn-outline"}`}>{v.label}</Link>
        ))}
      </nav>
      <form className="flex gap-2" role="search">
        <input type="hidden" name="grupo" value={g} />
        <label htmlFor="q" className="sr-only">Buscar</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Buscar por número, cliente o descripción" className="input" />
        <button className="btn-outline">Buscar</button>
      </form>
      {orders.length ? (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/pedidos/${o.id}`} className="card flex flex-col gap-2 p-4 transition-colors hover:border-gold/50 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0">
                  <span className="font-mono text-gold-soft">{o.number}</span> · <span className="font-semibold">{o.customer_name}</span>
                  <span className="block truncate text-sm text-muted">{o.quantity} × {o.description}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3 text-sm">
                  {o.due_date && <span className="text-muted">Entrega: {fmtDate(o.due_date)}</span>}
                  {o.approved_amount !== null && <span>{formatMoney(o.approved_amount)}</span>}
                  <OrderBadge s={o.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="card p-8 text-center text-muted">No hay pedidos en “{GROUPS[g].label}”.</p>
      )}
      <p className="hint">Estados: {ORDER_STATUSES.map((s) => ORDER_STATUS_LABEL[s]).join(" → ")}</p>
    </div>
  );
}
