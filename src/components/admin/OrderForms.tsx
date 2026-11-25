"use client";
import { useActionState } from "react";
import { changeOrderStatus, saveOrder } from "@/app/admin/(panel)/pedidos/actions";
import { ORDER_STATUS_LABEL } from "@/lib/domain/labels";
import { ORDER_STATUSES, type Order, type Product } from "@/lib/domain/types";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

export function OrderForm({ order, products }: { order?: Order; products: Pick<Product, "id" | "name">[] }) {
  const [state, action] = useActionState<ActionState, FormData>(saveOrder, {});
  const o = order;
  return (
    <form action={action} className="card space-y-4 p-5" noValidate>
      {o && <input type="hidden" name="id" value={o.id} />}
      <h2 className="font-semibold">{o ? "Datos del pedido" : "Nuevo pedido"}</h2>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="customer_name" className="label">Cliente <span className="text-gold">*</span></label>
          <input id="customer_name" name="customer_name" defaultValue={o?.customer_name} className="input" />
          <FieldError state={state} name="customer_name" />
        </div>
        <div>
          <label htmlFor="customer_phone" className="label">Teléfono</label>
          <input id="customer_phone" name="customer_phone" type="tel" defaultValue={o?.customer_phone ?? ""} className="input" />
          <FieldError state={state} name="customer_phone" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="product_id" className="label">Producto del catálogo</label>
          <select id="product_id" name="product_id" defaultValue={o?.product_id ?? ""} className="input">
            <option value="">Personalizado / ninguno</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Descripción <span className="text-gold">*</span></label>
          <textarea id="description" name="description" rows={3} defaultValue={o?.description} className="input" />
          <FieldError state={state} name="description" />
        </div>
        <div>
          <label htmlFor="quantity" className="label">Cantidad <span className="text-gold">*</span></label>
          <input id="quantity" name="quantity" type="number" min={1} defaultValue={o?.quantity ?? 1} className="input" />
          <FieldError state={state} name="quantity" />
        </div>
        <div>
          <label htmlFor="approved_amount" className="label">Importe aprobado (USD)</label>
          <input id="approved_amount" name="approved_amount" inputMode="decimal" defaultValue={o?.approved_amount ?? ""} className="input" />
          <FieldError state={state} name="approved_amount" />
        </div>
        <div>
          <label htmlFor="due_date" className="label">Fecha de entrega acordada</label>
          <input id="due_date" name="due_date" type="date" defaultValue={o?.due_date ?? ""} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="internal_notes" className="label">Notas internas</label>
          <textarea id="internal_notes" name="internal_notes" rows={3} defaultValue={o?.internal_notes ?? ""} className="input" />
        </div>
      </div>
      <SubmitButton>{o ? "Guardar cambios" : "Crear pedido"}</SubmitButton>
    </form>
  );
}

export function OrderStatusForm({ order }: { order: Order }) {
  const [state, action] = useActionState<ActionState, FormData>(changeOrderStatus, {});
  const idx = ORDER_STATUSES.indexOf(order.status);
  const next = order.status !== "cancelado" && idx < ORDER_STATUSES.indexOf("entregado") ? ORDER_STATUSES[idx + 1] : null;
  return (
    <div className="card space-y-4 p-5">
      <h2 className="font-semibold">Estado del pedido</h2>
      <FormMessage state={state} />
      <ol className="flex flex-wrap gap-1.5" aria-label="Etapas">
        {ORDER_STATUSES.filter((s) => s !== "cancelado").map((s, i) => (
          <li key={s} className={`rounded-full px-2.5 py-1 text-xs ${s === order.status ? "bg-gold font-semibold text-ink" : i < idx && order.status !== "cancelado" ? "bg-gold/20 text-gold-soft" : "bg-white/5 text-muted"}`}>
            {ORDER_STATUS_LABEL[s]}
          </li>
        ))}
      </ol>
      {next && (
        <form action={action}>
          <input type="hidden" name="id" value={order.id} />
          <input type="hidden" name="status" value={next} />
          <SubmitButton className="btn-gold w-full" pendingText="Actualizando…">Avanzar a: {ORDER_STATUS_LABEL[next]}</SubmitButton>
        </form>
      )}
      <form action={action} className="space-y-3 border-t border-line pt-4">
        <input type="hidden" name="id" value={order.id} />
        <div>
          <label htmlFor="status" className="label">Cambiar a otro estado</label>
          <select id="status" name="status" defaultValue={order.status} className="input">
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="note" className="label">Comentario (opcional)</label>
          <input id="note" name="note" maxLength={300} className="input" />
        </div>
        <SubmitButton className="btn-outline btn-sm" pendingText="Actualizando…">Cambiar estado</SubmitButton>
      </form>
    </div>
  );
}
