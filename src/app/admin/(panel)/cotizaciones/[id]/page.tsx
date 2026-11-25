import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtDate, OrderBadge, QuoteBadge } from "@/components/admin/Badges";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { Documents } from "@/components/admin/Documents";
import { History } from "@/components/admin/History";
import { ConvertToOrderForm, QuoteManageForm } from "@/components/admin/QuoteForms";
import { CONTACT_CHANNEL_LABEL, QUOTE_STATUS_LABEL } from "@/lib/domain/labels";
import { displayPhone, formatMoney, whatsappLink } from "@/lib/links";
import { listConsents } from "@/lib/services/consents";
import { getQuoteDetail } from "@/lib/services/quotes";
import { removeQuote } from "../actions";

export const metadata = { title: "Cotización" };

export default async function QuoteDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const d = await getQuoteDetail(id);
  if (!d) notFound();
  const consents = await listConsents(id);
  const { quote: q, attachments, history, order, product } = d;
  const reply = `Hola ${q.name.split(" ")[0]}, te escribimos de DIVEKA Impresiones 3D por tu solicitud ${q.code}.`;
  const rows: [string, React.ReactNode][] = [
    ["Teléfono / WhatsApp", displayPhone(q.phone)],
    ["Prefiere contacto por", CONTACT_CHANNEL_LABEL[q.preferred_channel]],
    ...(q.email ? [["Correo", q.email] as [string, string]] : []),
    ...(q.instagram ? [["Instagram", `@${q.instagram}`] as [string, string]] : []),
    ["Tipo de producto", q.product_type],
    ...(product ? [["Producto del catálogo", <Link key="p" href={`/admin/productos/${product.id}`} className="text-gold-soft underline">{product.name}</Link>] as [string, React.ReactNode]] : []),
    ["Cantidad aproximada", q.quantity ?? "No indicó"],
    ["Fecha deseada", q.desired_date ? fmtDate(q.desired_date) : "No indicó"],
    ["Recibida", fmtDate(q.created_at, true)],
    ["Aceptó", fmtDate(q.consent_at, true)],
  ];
  return (
    <div className="space-y-6">
      <Link href="/admin/cotizaciones" className="text-sm text-muted hover:text-gold-soft">← Cotizaciones</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{q.code}</h1>
          <p className="text-muted">{q.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <QuoteBadge s={q.status} />
          <a href={whatsappLink(q.phone, reply)} target="_blank" rel="noopener noreferrer" className="btn-gold btn-sm">Responder por WhatsApp</a>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Idea del cliente</h2>
            <p className="whitespace-pre-line text-cream/90">{q.description}</p>
            {q.notes && <p className="mt-4 text-sm text-muted"><strong className="text-cream">Observaciones:</strong> {q.notes}</p>}
          </section>
          <Documents owner={{ entity_type: "quote", entity_id: q.id }} order={order} />
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Datos de contacto</h2>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Registro de aceptación</h2>
            {consents?.length ? (
              <ul className="space-y-4 text-sm">
                {consents.map((c) => (
                  <li key={c.id}>
                    <p className="font-semibold">{c.document === "terminos" ? "Términos y condiciones" : "Política de privacidad"} · versión {c.version}</p>
                    <p className="text-muted">{fmtDate(c.accepted_at, true)} · {c.origin} · {c.method}</p>
                    <p className="mt-1">“{c.statement}”</p>
                    <p className="mt-1 text-xs break-all text-muted">Navegador: {c.user_agent ?? "no disponible"} · Huella de conexión: {c.ip_hash ?? "no disponible"}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">{consents ? "Esta solicitud no tiene registro detallado (es anterior a esta función o quedó anotado en Actividad)." : "Falta correr la migración 000007 en Supabase. Mientras tanto, la aceptación queda anotada en Actividad."}</p>
            )}
          </section>
          <section className="card p-5">
            <h2 className="mb-1 font-semibold">Fotos de referencia</h2>
            <p className="hint mb-3">Archivos privados: solo los ve el administrador.</p>
            {attachments.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {attachments.map((a) => (
                  <li key={a.id}>
                    <a href={`/api/admin/archivos/${a.id}`} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl border border-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img width={640} height={640} src={`/api/admin/archivos/${a.id}`} alt={`Referencia ${a.original_name}`} className="aspect-square w-full object-cover" loading="lazy" />
                    </a>
                    <p className="mt-1 truncate text-xs text-muted">{a.original_name}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">El cliente no adjuntó fotos.</p>
            )}
          </section>
          <History items={history} labels={QUOTE_STATUS_LABEL} />
        </div>
        <div className="space-y-6">
          <section className="card space-y-3 p-5">
            <h2 className="font-semibold">Pedido</h2>
            {order ? (
              <>
                <p className="text-sm">Esta cotización ya tiene un pedido:</p>
                <Link href={`/admin/pedidos/${order.id}`} className="flex items-center justify-between rounded-xl border border-gold/40 p-3 hover:bg-gold/5">
                  <span className="font-mono text-gold-soft">{order.number}</span>
                  <OrderBadge s={order.status} />
                </Link>
              </>
            ) : q.status === "rechazada" || q.status === "cancelada" ? (
              <p className="text-sm text-muted">No se puede crear un pedido de una cotización {QUOTE_STATUS_LABEL[q.status].toLowerCase()}.</p>
            ) : (
              <>
                <p className="text-sm text-muted">Cuando el cliente acepte, crea el pedido. {q.quoted_amount !== null && `Importe: ${formatMoney(q.quoted_amount)}.`}</p>
                <ConvertToOrderForm quoteId={q.id} />
              </>
            )}
          </section>
          <QuoteManageForm quote={q} />
          <section className="card space-y-3 p-5">
            <h2 className="font-semibold">Eliminar</h2>
            <p className="text-sm text-muted">Borra la solicitud, sus fotos, sus PDF y su historial.</p>
            <DeleteForm id={q.id} action={removeQuote} label="Eliminar cotización" confirm={`¿Eliminar ${q.code} de ${q.name}, con sus fotos y PDF? No se puede deshacer.`} />
          </section>
        </div>
      </div>
    </div>
  );
}
