import { ORDER_STATUS_LABEL, PRODUCT_STATUS_LABEL, QUOTE_STATUS_LABEL } from "@/lib/domain/labels";
import type { OrderStatus, ProductStatus, QuoteStatus } from "@/lib/domain/types";

const tone = {
  gold: "bg-gold/15 text-gold-soft border-gold/40",
  ok: "bg-ok/10 text-ok border-ok/40",
  muted: "bg-white/5 text-muted border-line",
  danger: "bg-danger/10 text-danger border-danger/40",
  info: "bg-sky-400/10 text-sky-300 border-sky-400/30",
};

function Pill({ t, children }: { t: keyof typeof tone; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone[t]}`}>{children}</span>;
}

export function QuoteBadge({ s }: { s: QuoteStatus }) {
  const t = s === "nueva" ? "gold" : s === "aceptada" ? "ok" : s === "rechazada" || s === "cancelada" ? "danger" : "info";
  return <Pill t={t}>{QUOTE_STATUS_LABEL[s]}</Pill>;
}

export function OrderBadge({ s }: { s: OrderStatus }) {
  const t = s === "entregado" ? "ok" : s === "listo" ? "gold" : s === "cancelado" ? "danger" : s === "pendiente_confirmar" ? "muted" : "info";
  return <Pill t={t}>{ORDER_STATUS_LABEL[s]}</Pill>;
}

export function ProductStatusBadge({ s }: { s: ProductStatus }) {
  return <Pill t={s === "publicado" ? "ok" : s === "oculto" ? "danger" : "muted"}>{PRODUCT_STATUS_LABEL[s].split(" (")[0]}</Pill>;
}

export function SampleBadge() {
  return <Pill t="gold">EJEMPLO</Pill>;
}

export function fmtDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "America/Guayaquil",
  });
}
