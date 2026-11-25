import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { fmtDate } from "@/components/admin/Badges";
import { dashboardStats } from "@/lib/services/metrics";

function Stat({ label, value, href, hint, accent }: { label: string; value: string | number; href?: string; hint?: string; accent?: boolean }) {
  const body = (
    <div className={`card relative h-full overflow-hidden p-5 ${accent ? "border-gold/70 bg-gold/10" : ""} ${href ? "transition-colors hover:border-gold/70" : ""}`}>
      {accent && <span className="absolute inset-x-0 top-0 h-1 bg-gold" aria-hidden />}
      <p className="text-xs font-semibold tracking-wider text-gold-soft uppercase">{label}</p>
      <p className={`mt-2 text-4xl font-bold tabular-nums ${accent ? "text-gold" : "text-white"}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(1)}%`);

export default async function Dashboard() {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const s = await dashboardStats(30);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Resumen del negocio</h1>
          <p className="text-sm text-muted">Lo que necesita tu atención hoy.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/cotizaciones" className="btn-gold">Ver cotizaciones</Link>
          <Link href="/admin/pedidos" className="btn-outline">Ver pedidos</Link>
        </div>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Pendientes">
        <Stat label="Cotizaciones nuevas" value={s.newQuotes} href="/admin/cotizaciones?estado=nueva" accent={s.newQuotes > 0} />
        <Stat label="Pedidos pendientes" value={s.pendingOrders} href="/admin/pedidos?grupo=pendientes" hint="Por confirmar o confirmados" />
        <Stat label="En fabricación" value={s.inProduction} href="/admin/pedidos?grupo=fabricacion" hint="Preparación, impresión o acabado" />
        <Stat label="Productos publicados" value={s.publishedProducts} href="/admin/productos?estado=publicado" />
      </section>

      <section aria-labelledby="t-com">
        <h2 id="t-com" className="mb-4 text-lg">Ventas · últimos {s.days} días</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Cotizaciones aceptadas" value={s.acceptedQuotes} href="/admin/cotizaciones?estado=aceptada" />
          <Stat label="Pedidos entregados" value={s.deliveredOrders} href="/admin/pedidos?grupo=cerrados" />
          <Stat label="Pedidas desde el catálogo" value={s.quotesFromCatalog} hint="Cotizaciones de un producto del catálogo" />
          <div className="card h-full p-5">
            <p className="text-xs font-semibold tracking-wider text-gold-soft uppercase">Más solicitados</p>
            {s.topProducts.length ? (
              <ol className="mt-2 space-y-1 text-sm">
                {s.topProducts.map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <Link href={`/admin/productos/${p.id}`} className="truncate hover:text-gold-soft">{p.name}</Link>
                    <span className="font-bold text-white tabular-nums">{p.count}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-muted">Aún no hay cotizaciones de productos.</p>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="t-ind">
        <h2 id="t-ind" className="mb-4 text-lg">Indicadores · últimos {s.days} días</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <Stat label="Visitas" value={s.visits} />
          <Stat label="Clics a WhatsApp" value={s.whatsappClicks} />
          <Stat label="Clics a redes" value={s.socialClicks} />
          <Stat label="Cotizaciones" value={s.quotesPeriod} />
          <Stat label="Pedidos" value={s.ordersPeriod} />
          <Stat label="Conversión" value={pct(s.quoteToOrder)} hint={`Visita → cotización: ${pct(s.visitToQuote)}`} />
        </div>
        <p className="hint mt-2">Todos los números son MEDIDOS por el sistema (no estimados). Conversión = pedidos ÷ cotizaciones del periodo. Las visitas y los clics a WhatsApp/redes se cuentan sin cookies; si el visitante tiene bloqueadores, algunos clics pueden no contarse.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5" aria-labelledby="t-nuevas">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="t-nuevas" className="font-semibold">Cotizaciones por atender</h2>
            <Link href="/admin/cotizaciones" className="text-sm text-gold-soft hover:underline">Ver todas</Link>
          </div>
          {s.recentQuotes.length ? (
            <ul className="divide-y divide-line">
              {s.recentQuotes.map((q) => (
                <li key={q.id}>
                  <Link href={`/admin/cotizaciones/${q.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-gold-soft">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{q.name} · {q.product_type}</span>
                      <span className="block text-xs text-muted">{q.code} · {fmtDate(q.created_at, true)}</span>
                    </span>
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No hay cotizaciones nuevas. 🎉</p>
          )}
        </section>

        <section className="card p-5" aria-labelledby="t-act">
          <h2 id="t-act" className="mb-3 font-semibold">Actividad reciente</h2>
          {s.activity.length ? (
            <ul className="space-y-2.5 text-sm">
              {s.activity.map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate">{a.summary}</span>
                  <span className="shrink-0 text-xs text-muted">{fmtDate(a.created_at, true)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Aún no hay actividad.</p>
          )}
        </section>
      </div>
    </div>
  );
}
