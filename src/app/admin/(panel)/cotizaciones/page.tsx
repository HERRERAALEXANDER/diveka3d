import { requireAdmin } from "@/lib/auth/session";
import Link from "next/link";
import { fmtDate, QuoteBadge } from "@/components/admin/Badges";
import { QUOTE_STATUS_LABEL } from "@/lib/domain/labels";
import { QUOTE_STATUSES, type QuoteStatus } from "@/lib/domain/types";
import { listQuotes } from "@/lib/services/quotes";

export const metadata = { title: "Cotizaciones" };

export default async function QuotesAdmin({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  await requireAdmin(); // el layout no basta: Next puede servir la página sin volver a ejecutarlo
  const sp = await searchParams;
  const status = QUOTE_STATUSES.includes(sp.estado as QuoteStatus) ? (sp.estado as QuoteStatus) : undefined;
  const quotes = await listQuotes({ status, q: sp.q });
  const tab = (s?: QuoteStatus) => {
    const p = new URLSearchParams();
    if (s) p.set("estado", s);
    if (sp.q) p.set("q", sp.q);
    return `/admin/cotizaciones${p.size ? `?${p}` : ""}`;
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl">Cotizaciones</h1>
        <p className="text-sm text-muted">Solicitudes recibidas desde la web. Una cotización no es una venta hasta que se acepta.</p>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Filtrar por estado">
        <Link href={tab()} className={`btn-sm ${!status ? "btn-gold" : "btn-outline"}`}>Todas</Link>
        {QUOTE_STATUSES.map((s) => (
          <Link key={s} href={tab(s)} className={`btn-sm ${status === s ? "btn-gold" : "btn-outline"}`}>{QUOTE_STATUS_LABEL[s]}</Link>
        ))}
      </nav>
      <form className="flex gap-2" role="search">
        {status && <input type="hidden" name="estado" value={status} />}
        <label htmlFor="q" className="sr-only">Buscar</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Buscar por código, nombre, teléfono o idea" className="input" />
        <button className="btn-outline">Buscar</button>
      </form>
      {quotes.length ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line bg-surface-2 text-xs tracking-wider uppercase">
              <tr>
                <th className="p-3 font-medium">Código</th>
                <th className="p-3 font-medium">Cliente</th>
                <th className="p-3 font-medium">Producto / idea</th>
                <th className="p-3 font-medium">Recibida</th>
                <th className="p-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {quotes.map((q) => (
                <tr key={q.id} className="hover:bg-white/[0.03]">
                  <td className="p-3 font-mono"><Link href={`/admin/cotizaciones/${q.id}`} className="text-gold-soft hover:underline">{q.code}</Link></td>
                  <td className="p-3">{q.name}</td>
                  <td className="max-w-[260px] truncate p-3">{q.product_type} — <span className="text-muted">{q.description}</span></td>
                  <td className="p-3 whitespace-nowrap text-muted">{fmtDate(q.created_at, true)}</td>
                  <td className="p-3"><QuoteBadge s={q.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="card p-8 text-center text-muted">No hay cotizaciones{status ? ` en estado “${QUOTE_STATUS_LABEL[status]}”` : ""}.</p>
      )}
    </div>
  );
}
