import Link from "next/link";
import { totales } from "@/lib/domain/cotizacion";
import type { Order } from "@/lib/domain/types";
import { env } from "@/lib/env";
import { formatMoney, whatsappLink } from "@/lib/links";
import { listDocuments, type Owner } from "@/lib/services/documents";
import { documentPath } from "@/lib/tracking";
import { fmtDate } from "./Badges";
import { OpenDocumentForm, SharePdfButton } from "./DocumentForms";
import { CopyButton } from "./ui";

const ESTADO = {
  borrador: ["Borrador", "bg-white/10 text-cream"],
  vigente: ["Vigente", "bg-ok/15 text-ok"],
  reemplazada: ["Reemplazada", "bg-white/5 text-muted"],
  vencida: ["Vencida", "bg-danger/15 text-danger"],
  anulada: ["Sin efecto", "bg-danger/15 text-danger"],
} as const;

/** Cotizaciones en PDF de una solicitud o de un pedido creado a mano. */
export async function Documents({ owner, order }: { owner: Owner; order?: Order | null }) {
  const docs = await listDocuments(owner);
  const draft = docs?.find((d) => d.estado === "borrador");
  const current = docs?.find((d) => d.issued_at);
  const total = current ? totales(current).total : null;
  return (
    <section id="documentos" className="card scroll-mt-24 space-y-4 border-gold/40 p-5" aria-labelledby="t-documentos">
      <div>
        <h2 id="t-documentos" className="font-semibold">Cotización en PDF</h2>
        <p className="hint">Se edita mientras es borrador. Al emitirla se bloquea; para cambiarla se crea otra versión.</p>
      </div>
      {docs === null ? (
        <p className="text-sm text-muted">Falta correr la migración 000008 en Supabase.</p>
      ) : (
        <>
          {docs.length > 0 && (
            <ul className="space-y-3">
              {docs.map((d) => {
                const link = `${env.siteUrl}${documentPath(d.id)}`;
                const message = `Hola ${d.customer_name.split(" ")[0]}, te compartimos la cotización ${d.number} de DIVEKA Impresiones 3D por ${formatMoney(totales(d).total)}: ${link}`;
                const enviar = d.estado === "vigente";
                return (
                  <li key={d.id} className="space-y-3 rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-mono text-gold-soft">{d.number}</p>
                        <p className="text-xs text-muted">
                          {formatMoney(totales(d).total)} · {d.issued_at ? `emitida ${fmtDate(d.issued_at, true)} · válida hasta ${fmtDate(d.valid_until)}` : `guardada ${fmtDate(d.updated_at, true)}`}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ESTADO[d.estado][1]}`}>{ESTADO[d.estado][0]}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {enviar && d.customer_phone && (
                        <a href={whatsappLink(d.customer_phone, message)} target="_blank" rel="noopener noreferrer" className="btn-gold btn-sm">Enviar por WhatsApp</a>
                      )}
                      {enviar && <SharePdfButton id={d.id} number={d.number} />}
                      {enviar && d.customer_email && (
                        <a href={`mailto:${d.customer_email}?subject=${encodeURIComponent(`Cotización ${d.number} · DIVEKA Impresiones 3D`)}&body=${encodeURIComponent(message)}`} className="btn-outline btn-sm">Enviar por correo</a>
                      )}
                      {enviar && <CopyButton text={link} label="Copiar enlace" />}
                      {d.estado === "borrador" ? (
                        <Link href={`/admin/documentos/${d.id}`} className="btn-gold btn-sm">Continuar editando</Link>
                      ) : (
                        <a href={`/api/admin/documentos/${d.id}`} target="_blank" rel="noopener" className="btn-outline btn-sm">Ver PDF ↗</a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {order && total !== null && order.approved_amount !== total && (
            <p className="rounded-xl border border-gold/40 p-3 text-sm">
              El pedido <Link href={`/admin/pedidos/${order.id}`} className="font-mono text-gold-soft underline">{order.number}</Link> tiene {formatMoney(order.approved_amount) ?? "sin importe"} y la cotización {formatMoney(total)}. Actualiza el importe del pedido cuando el cliente apruebe.
            </p>
          )}
          {!draft && <OpenDocumentForm owner={owner} label={current ? `Editar (crea la versión ${docs[0].version + 1})` : "Preparar cotización en PDF"} />}
        </>
      )}
    </section>
  );
}
