"use client";
import { useActionState } from "react";
import { createOrderFromQuote, saveQuote } from "@/app/admin/(panel)/cotizaciones/actions";
import { QUOTE_STATUS_LABEL } from "@/lib/domain/labels";
import { QUOTE_STATUSES, type Quote } from "@/lib/domain/types";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

export function QuoteManageForm({ quote }: { quote: Quote }) {
  const [state, action] = useActionState<ActionState, FormData>(saveQuote, {});
  return (
    <form action={action} className="card space-y-4 p-5">
      <h2 className="font-semibold">Gestionar</h2>
      <input type="hidden" name="id" value={quote.id} />
      <FormMessage state={state} />
      <div>
        <label htmlFor="status" className="label">Estado</label>
        <select id="status" name="status" defaultValue={quote.status} className="input">
          {QUOTE_STATUSES.map((s) => <option key={s} value={s}>{QUOTE_STATUS_LABEL[s]}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="quoted_amount" className="label">Precio presupuestado (USD)</label>
        <input id="quoted_amount" name="quoted_amount" inputMode="decimal" defaultValue={quote.quoted_amount ?? ""} className="input" placeholder="Solo si ya lo calculaste" />
        <FieldError state={state} name="quoted_amount" />
      </div>
      <div>
        <label htmlFor="note" className="label">Comentario del cambio (opcional)</label>
        <input id="note" name="note" maxLength={300} className="input" placeholder="Ej.: enviada cotización por WhatsApp" />
      </div>
      <div>
        <label htmlFor="internal_notes" className="label">Notas internas</label>
        <textarea id="internal_notes" name="internal_notes" rows={4} defaultValue={quote.internal_notes ?? ""} className="input" />
        <p className="hint">Solo las ve el administrador.</p>
      </div>
      <SubmitButton>Guardar</SubmitButton>
    </form>
  );
}

export function ConvertToOrderForm({ quoteId }: { quoteId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(createOrderFromQuote, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={quoteId} />
      <FormMessage state={state} />
      <SubmitButton className="btn-gold w-full" pendingText="Creando pedido…" confirm="¿Crear el pedido? La cotización quedará como Aceptada.">
        Crear pedido desde esta cotización
      </SubmitButton>
    </form>
  );
}
