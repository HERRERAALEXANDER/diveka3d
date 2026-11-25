import "server-only";
import type { Order, OrderStatus } from "@/lib/domain/types";
import { getStore, UniqueViolationError } from "@/lib/store";
import { logActivity, newId, nowISO, removeTraces, UserError } from "./common";

type NewOrder = Pick<
  Order,
  "quote_id" | "contact_id" | "customer_name" | "customer_phone" | "product_id" | "description" | "quantity" | "approved_amount" | "due_date" | "internal_notes"
>;

async function nextNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `PED-${year}-`;
  const all = await getStore().list("orders", {});
  const max = all
    .filter((o) => o.number.startsWith(prefix))
    .reduce((m, o) => Math.max(m, Number(o.number.slice(prefix.length)) || 0), 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export async function createOrderRecord(data: NewOrder, actor: string): Promise<Order> {
  const store = getStore();
  for (let attempt = 0; attempt < 5; attempt++) {
    const now = nowISO();
    try {
      const order = await store.insert("orders", {
        id: newId(),
        number: await nextNumber(),
        ...data,
        delivered_at: null,
        status: "pendiente_confirmar",
        created_at: now,
        updated_at: now,
      });
      await store.insert("status_history", {
        id: newId(),
        entity_type: "order",
        entity_id: order.id,
        from_status: null,
        to_status: "pendiente_confirmar",
        note: data.quote_id ? "Creado desde una cotización" : "Pedido creado",
        actor,
        created_at: now,
      });
      await logActivity(actor, "pedido.crear", "order", order.id, `Creó el pedido ${order.number}`);
      return order;
    } catch (e) {
      // Si el choque es por la cotización (ya tiene pedido), se informa hacia arriba.
      if (e instanceof UniqueViolationError && !e.columns.join().includes("quote_id") && attempt < 4) continue;
      throw e;
    }
  }
  throw new Error("No se pudo numerar el pedido");
}

export async function listOrders(opts: { status?: OrderStatus; q?: string; statuses?: OrderStatus[] } = {}) {
  return getStore().list("orders", {
    where: opts.status ? { status: opts.status } : opts.statuses ? { status: { in: opts.statuses } } : undefined,
    search: opts.q ? { columns: ["number", "customer_name", "customer_phone", "description"], term: opts.q } : undefined,
    orderBy: [{ column: "created_at", ascending: false }],
  });
}

export async function getOrderDetail(id: string) {
  const store = getStore();
  const order = await store.get("orders", id);
  if (!order) return null;
  const [history, quote, product] = await Promise.all([
    store.list("status_history", { where: { entity_type: "order", entity_id: id }, orderBy: [{ column: "created_at", ascending: false }] }),
    order.quote_id ? store.get("quotes", order.quote_id) : null,
    order.product_id ? store.get("products", order.product_id) : null,
  ]);
  return { order, history, quote, product };
}

export async function updateOrder(id: string, patch: Partial<NewOrder>, actor: string) {
  const row = await getStore().update("orders", id, { ...patch, updated_at: nowISO() });
  await logActivity(actor, "pedido.editar", "order", id, `Editó el pedido ${row.number}`);
  return row;
}

export async function setOrderStatus(id: string, status: OrderStatus, note: string | null, actor: string) {
  const store = getStore();
  const current = await store.get("orders", id);
  if (!current) throw new UserError("El pedido no existe.");
  if (current.status === status) return current;
  const now = nowISO();
  const row = await store.update("orders", id, {
    status,
    delivered_at: status === "entregado" ? now : current.delivered_at,
    updated_at: now,
  });
  await store.insert("status_history", {
    id: newId(),
    entity_type: "order",
    entity_id: id,
    from_status: current.status,
    to_status: status,
    note,
    actor,
    created_at: now,
  });
  await logActivity(actor, "pedido.estado", "order", id, `${current.number}: ${current.status} → ${status}`);
  return row;
}

export async function deleteOrder(id: string, actor: string) {
  const store = getStore();
  const order = await store.get("orders", id);
  if (!order) throw new UserError("El pedido ya no existe.");
  await removeTraces("order", id);
  await store.remove("orders", id);
  await logActivity(actor, "pedido.eliminar", "system", null, `Eliminó el pedido ${order.number}`);
}

/**
 * Vista PÚBLICA de un pedido (para el enlace privado de seguimiento): solo lo que el cliente necesita.
 * Nunca incluye teléfono, notas internas, notas del historial ni quién hizo cada cambio.
 */
export async function getOrderTracking(id: string) {
  const store = getStore();
  const order = await store.get("orders", id);
  if (!order) return null;
  const history = await store.list("status_history", { where: { entity_type: "order", entity_id: id }, orderBy: [{ column: "created_at", ascending: true }] });
  return {
    number: order.number,
    firstName: order.customer_name.split(" ")[0],
    description: order.description,
    quantity: order.quantity,
    due_date: order.due_date,
    status: order.status,
    created_at: order.created_at,
    delivered_at: order.delivered_at,
    steps: history.map((h) => ({ status: h.to_status, at: h.created_at })),
  };
}
