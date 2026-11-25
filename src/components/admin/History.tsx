import type { StatusHistory } from "@/lib/domain/types";
import { fmtDate } from "./Badges";

export function History({ items, labels }: { items: StatusHistory[]; labels: Record<string, string> }) {
  return (
    <section className="card p-5">
      <h2 className="mb-3 font-semibold">Historial de cambios</h2>
      <ol className="space-y-3 border-l border-line pl-4">
        {items.map((h) => (
          <li key={h.id} className="relative text-sm">
            <span className="absolute top-1.5 -left-[21px] h-2.5 w-2.5 rounded-full bg-gold" aria-hidden />
            <p>
              {h.from_status ? <>{labels[h.from_status] ?? h.from_status} → </> : null}
              <strong className="text-gold-soft">{labels[h.to_status] ?? h.to_status}</strong>
            </p>
            <p className="text-xs text-muted">{fmtDate(h.created_at, true)} · {h.actor}</p>
            {h.note && <p className="mt-0.5 text-xs text-cream/80">“{h.note}”</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}
