import type { QuoteDocument } from "./types";

const cents = (n: number) => Math.round(n * 100);

/** Se suma en centavos para que nunca aparezcan diferencias de redondeo. */
export function totales(d: Pick<QuoteDocument, "items" | "discount" | "shipping" | "deposit">) {
  const subtotal = d.items.reduce((s, i) => s + i.quantity * cents(i.unit_price), 0);
  const total = subtotal - cents(d.discount) + cents(d.shipping);
  return { subtotal: subtotal / 100, total: total / 100, saldo: (total - cents(d.deposit)) / 100 };
}

export type EstadoDocumento = "borrador" | "vigente" | "reemplazada" | "vencida" | "anulada";

export function estadoDocumento(
  d: Pick<QuoteDocument, "issued_at" | "version" | "valid_until">,
  ctx: { ultimaEmitida: number; anulada: boolean; acordada: boolean; hoy: string },
): EstadoDocumento {
  if (!d.issued_at) return "borrador";
  if (d.version < ctx.ultimaEmitida) return "reemplazada";
  if (ctx.anulada) return "anulada";
  return !ctx.acordada && d.valid_until < ctx.hoy ? "vencida" : "vigente";
}
