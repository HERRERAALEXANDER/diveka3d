import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/public/Icons";
import { fmtDate } from "@/components/admin/Badges";
import { ORDER_STATUS_LABEL } from "@/lib/domain/labels";
import type { OrderStatus } from "@/lib/domain/types";
import { whatsappLink } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";
import { getOrderTracking } from "@/lib/services/orders";
import { verifyTracking } from "@/lib/tracking";

// Página privada: nunca debe aparecer en buscadores ni guardarse en caché.
export const metadata: Metadata = { title: "Seguimiento de tu pedido", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Recorrido normal de un pedido (el estado "cancelado" se muestra aparte). */
const FLOW: OrderStatus[] = ["pendiente_confirmar", "confirmado", "en_preparacion", "en_impresion", "en_acabado", "listo", "entregado"];

export default async function TrackingPage({ params }: { params: Promise<{ id: string; firma: string }> }) {
  const { id, firma } = await params;
  // Si la firma no coincide, la página "no existe" (no se revela si el pedido existe o no).
  if (!verifyTracking(id, firma)) notFound();
  const t = await getOrderTracking(id);
  if (!t) notFound();
  const { settings } = await getPublicContext();
  const cancelled = t.status === "cancelado";
  const current = FLOW.indexOf(t.status);
  const when = (s: OrderStatus) => [...t.steps].reverse().find((x) => x.status === s)?.at ?? (s === "pendiente_confirmar" ? t.created_at : undefined);

  return (
    <div className="container-page max-w-3xl py-12">
      <p className="eyebrow">Seguimiento de pedido</p>
      <h1 className="mt-3 text-4xl">Hola, {t.firstName}</h1>
      <p className="mt-2 text-cream/90">
        Pedido <strong className="dato text-cream">{t.number}</strong> · creado el {fmtDate(t.created_at)}
      </p>

      <div className={`mt-8 rounded-3xl border p-6 sm:p-8 ${cancelled ? "border-danger/50 bg-danger/10" : "border-gold/40 bg-surface"}`}>
        <p className="text-sm text-muted">Estado actual</p>
        <p className={`mt-1 font-display text-3xl ${cancelled ? "text-danger" : "text-gold"}`}>{ORDER_STATUS_LABEL[t.status]}</p>
        {t.due_date && !cancelled && t.status !== "entregado" && <p className="mt-2 text-sm text-cream/90">Fecha acordada: {fmtDate(t.due_date)}</p>}
      </div>

      {!cancelled && (
        <ol className="mt-8 space-y-0" aria-label="Etapas del pedido">
          {FLOW.map((s, i) => {
            const done = i <= current;
            const at = when(s);
            return (
              <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                {i < FLOW.length - 1 && <span className={`absolute top-8 left-[15px] h-[calc(100%-1.5rem)] w-0.5 ${i < current ? "bg-gold" : "bg-line"}`} aria-hidden />}
                <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold ${done ? "border-gold bg-gold text-[var(--text-on-gold)]" : "border-line bg-surface text-muted"}`}>
                  {done ? "✓" : i + 1}
                </span>
                <span className="pt-1">
                  <span className={`block font-semibold ${i === current ? "text-gold" : done ? "text-cream" : "text-muted"}`}>{ORDER_STATUS_LABEL[s]}</span>
                  {done && at && <span className="block text-xs text-muted">{fmtDate(at, true)}</span>}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <section className="card mt-10 p-6" aria-labelledby="t-detalle">
        <h2 id="t-detalle" className="font-semibold">Tu pedido</h2>
        <p className="mt-2 whitespace-pre-line text-cream/85">{t.description}</p>
        <p className="mt-2 text-sm text-muted">Cantidad: {t.quantity}</p>
      </section>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <a href={whatsappLink(settings.whatsapp_number, `Hola DIVEKA, consulto por mi pedido ${t.number}.`)} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn-gold px-7">
          <WhatsAppIcon className="h-5 w-5" /> Preguntar por mi pedido
        </a>
        <Link href="/" className="btn-outline px-7">Ir a la web de DIVEKA</Link>
      </div>
      <p className="mt-6 text-xs text-muted">Este enlace es privado: compártelo solo con quien quieras que vea tu pedido.</p>
    </div>
  );
}
