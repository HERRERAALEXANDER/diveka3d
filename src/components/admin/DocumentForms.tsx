"use client";
import { useActionState, useState } from "react";
import { discardDocumentForm, openDocument, saveDocumentForm } from "@/app/admin/(panel)/documentos/actions";
import { totales } from "@/lib/domain/cotizacion";
import { DELIVERY_OPTIONS, PAYMENT_OPTIONS } from "@/lib/domain/labels";
import type { QuoteDocument } from "@/lib/domain/types";
import { formatMoney } from "@/lib/links";
import { FieldError, FormMessage, SubmitButton, type ActionState } from "./ui";

const num = (s: string) => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const text = (n: number) => (n ? String(n) : "");

/** Los campos guardan lo escrito aunque el servidor devuelva un error: no se pierde nada. */
export function DocumentEditor({ doc }: { doc: QuoteDocument }) {
  const [state, action] = useActionState<ActionState, FormData>(saveDocumentForm, {});
  const [f, setF] = useState({
    customer_name: doc.customer_name,
    customer_phone: doc.customer_phone ?? "",
    customer_email: doc.customer_email ?? "",
    discount: text(doc.discount),
    shipping: text(doc.shipping),
    deposit: text(doc.deposit),
    delivery_date: doc.delivery_date ?? "",
    delivery: doc.delivery ?? "",
    payment_terms: doc.payment_terms ?? "",
    valid_until: doc.valid_until,
    notes: doc.notes ?? "",
    conditions: doc.conditions,
  });
  const [items, setItems] = useState(() => doc.items.map((i, key) => ({ key, description: i.description, quantity: String(i.quantity), unit_price: text(i.unit_price) })));
  const set = (name: keyof typeof f, value: string) => setF((p) => ({ ...p, [name]: value }));
  const field = (name: keyof typeof f) => ({
    id: name,
    name,
    value: f[name],
    className: name === "conditions" ? "input" : "input uppercase",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(name, e.target.value),
  });
  const setItem = (key: number, patch: Partial<(typeof items)[number]>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const t = totales({
    items: items.map((i) => ({ description: i.description, quantity: Math.trunc(num(i.quantity)), unit_price: num(i.unit_price) })),
    discount: num(f.discount),
    shipping: num(f.shipping),
    deposit: num(f.deposit),
  });
  return (
    <div className="space-y-6">
      {/* React reinicia el formulario al guardar y dejaba las listas en "ELEGIR…": aquí no se reinicia. */}
      <form action={action} onReset={(e) => e.preventDefault()} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
        <input type="hidden" name="id" value={doc.id} />
        <input type="hidden" name="items" value={JSON.stringify(items.map(({ description, quantity, unit_price }) => ({ description, quantity, unit_price })))} />
        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Datos del cliente</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="customer_name" className="label">Nombre <span className="text-gold">*</span></label>
                <input {...field("customer_name")} />
                <FieldError state={state} name="customer_name" />
              </div>
              <div>
                <label htmlFor="customer_phone" className="label">WhatsApp</label>
                <input {...field("customer_phone")} type="tel" />
                <FieldError state={state} name="customer_phone" />
              </div>
              <div>
                <label htmlFor="customer_email" className="label">Correo</label>
                <input {...field("customer_email")} type="email" />
                <FieldError state={state} name="customer_email" />
              </div>
            </div>
          </section>
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Productos</h2>
            <FieldError state={state} name="items" />
            <ul className="space-y-4">
              {items.map((i, n) => (
                <li key={i.key} className="grid grid-cols-2 gap-3 border-b border-line pb-4 sm:grid-cols-[1fr_90px_120px_auto] sm:items-end">
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor={`d${i.key}`} className="label">Descripción {n + 1}</label>
                    <textarea id={`d${i.key}`} rows={2} maxLength={400} className="input uppercase" value={i.description} onChange={(e) => setItem(i.key, { description: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor={`q${i.key}`} className="label">Cantidad</label>
                    <input id={`q${i.key}`} inputMode="numeric" className="input" value={i.quantity} onChange={(e) => setItem(i.key, { quantity: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor={`p${i.key}`} className="label">Precio c/u (USD)</label>
                    <input id={`p${i.key}`} inputMode="decimal" className="input" value={i.unit_price} onChange={(e) => setItem(i.key, { unit_price: e.target.value })} />
                  </div>
                  <button type="button" className="btn-outline btn-sm" disabled={items.length === 1} aria-label={`Quitar producto ${n + 1}`} onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}>Quitar</button>
                </li>
              ))}
            </ul>
            <button type="button" className="btn-outline btn-sm" disabled={items.length >= 20} onClick={() => setItems((l) => [...l, { key: Math.max(...l.map((x) => x.key)) + 1, description: "", quantity: "1", unit_price: "" }])}>+ Agregar producto</button>
          </section>
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Acuerdo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="valid_until" className="label">Válida hasta <span className="text-gold">*</span></label>
                <input {...field("valid_until")} type="date" />
                <FieldError state={state} name="valid_until" />
              </div>
              <div>
                <label htmlFor="delivery_date" className="label">Fecha de entrega</label>
                <input {...field("delivery_date")} type="date" />
                <FieldError state={state} name="delivery_date" />
              </div>
            </div>
            <div>
              <ListField name="payment_terms" label="Forma de pago" options={PAYMENT_OPTIONS} max={600} value={f.payment_terms} onChange={set} />
              <p className="hint">Se copia sola en tu próxima cotización. Nunca escribas claves.</p>
              <FieldError state={state} name="payment_terms" />
            </div>
            <div>
              <ListField name="delivery" label="Entrega" options={DELIVERY_OPTIONS} max={300} value={f.delivery} onChange={set} />
              <FieldError state={state} name="delivery" />
            </div>
            <div>
              <label htmlFor="notes" className="label">Observaciones</label>
              <textarea {...field("notes")} rows={3} placeholder="Colores, medidas, acabado…" />
              <p className="hint">El cliente lo verá en el PDF.</p>
              <FieldError state={state} name="notes" />
            </div>
            <div>
              <label htmlFor="conditions" className="label">Condiciones <span className="text-gold">*</span></label>
              <textarea {...field("conditions")} rows={10} />
              <p className="hint">Una por línea. Salen de tus Términos y de tu Política de reembolsos.</p>
              <FieldError state={state} name="conditions" />
            </div>
          </section>
        </div>
        <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <h2 className="font-semibold">Total</h2>
          <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
            {(["discount", "shipping", "deposit"] as const).map((n) => (
              <div key={n}>
                <label htmlFor={n} className="label">{{ discount: "Descuento", shipping: "Envío", deposit: "Anticipo" }[n]} (USD)</label>
                <input {...field(n)} inputMode="decimal" placeholder="0" />
                <FieldError state={state} name={n} />
              </div>
            ))}
          </div>
          <dl className="space-y-2 border-t border-line pt-4 text-sm" aria-live="polite">
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(t.subtotal)}</dd></div>
            <div className="flex justify-between text-lg font-semibold"><dt>Total a pagar</dt><dd className="text-gold">{formatMoney(t.total)}</dd></div>
            {num(f.deposit) > 0 && <div className="flex justify-between"><dt className="text-muted">Saldo</dt><dd>{formatMoney(t.saldo)}</dd></div>}
          </dl>
          <p className="hint">Precio final, con los impuestos incluidos.</p>
          <FormMessage state={state} />
          <SubmitButton className="btn-outline w-full" value="guardar">Guardar borrador</SubmitButton>
          <a href={`/api/admin/documentos/${doc.id}`} target="_blank" rel="noopener" className="btn-outline w-full">Ver PDF guardado ↗</a>
          <SubmitButton className="btn-gold w-full" value="emitir" pendingText="Emitiendo…" confirm="¿Emitir esta cotización? Quedará bloqueada y lista para enviar.">Emitir cotización</SubmitButton>
        </aside>
      </form>
      <DiscardForm id={doc.id} />
    </div>
  );
}

const OTHER = "otra";

/** Lista desplegable con opción de escribir. El valor viaja en el campo oculto. */
function ListField<N extends string>({ name, label, options, max, value, onChange }: { name: N; label: string; options: string[]; max: number; value: string; onChange: (name: N, value: string) => void }) {
  const [other, setOther] = useState(value !== "" && !options.includes(value));
  return (
    <>
      <label htmlFor={name} className="label">{label}</label>
      <input type="hidden" name={name} value={value} />
      <select
        id={name}
        className="input"
        value={other ? OTHER : value}
        onChange={(e) => {
          setOther(e.target.value === OTHER);
          onChange(name, e.target.value === OTHER ? "" : e.target.value);
        }}
      >
        <option value="">ELEGIR…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
        <option value={OTHER}>OTRA (ESCRIBIR)</option>
      </select>
      {other && <textarea aria-label={`${label}: escribir otra`} rows={2} maxLength={max} className="input mt-2 uppercase" value={value} onChange={(e) => onChange(name, e.target.value)} />}
    </>
  );
}

function DiscardForm({ id }: { id: string }) {
  const [state, action] = useActionState<ActionState, FormData>(discardDocumentForm, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />
      <SubmitButton className="btn-outline btn-sm" pendingText="Descartando…" confirm="¿Descartar este borrador? No se puede recuperar.">Descartar borrador</SubmitButton>
    </form>
  );
}

export function OpenDocumentForm({ owner, label }: { owner: Pick<QuoteDocument, "entity_type" | "entity_id">; label: string }) {
  const [state, action] = useActionState<ActionState, FormData>(openDocument, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="entity_type" value={owner.entity_type} />
      <input type="hidden" name="entity_id" value={owner.entity_id} />
      <FormMessage state={state} />
      <SubmitButton className="btn-gold btn-sm" pendingText="Abriendo…">{label}</SubmitButton>
    </form>
  );
}

/** En el celular abre el menú de compartir con el PDF adjunto; donde no se puede, lo descarga. */
export function SharePdfButton({ id, number }: { id: string; number: string }) {
  const [msg, setMsg] = useState("");
  const share = async () => {
    setMsg("Preparando…");
    try {
      const res = await fetch(`/api/admin/documentos/${id}`);
      if (!res.ok) throw new Error();
      const file = new File([await res.blob()], `${number}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: `Cotización ${number}` });
          return setMsg("");
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return setMsg(""); // la persona cerró el menú
        }
      }
      const url = URL.createObjectURL(file);
      const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setMsg("PDF descargado.");
    } catch {
      setMsg("No se pudo preparar el PDF. Intenta otra vez.");
    }
  };
  return (
    <>
      <button type="button" className="btn-outline btn-sm" onClick={share}>Adjuntar o descargar PDF</button>
      <span role="status" className="text-xs text-muted">{msg}</span>
    </>
  );
}
