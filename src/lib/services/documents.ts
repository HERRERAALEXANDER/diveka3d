import "server-only";
import { estadoDocumento, totales } from "@/lib/domain/cotizacion";
import type { Order, Quote, QuoteDocument } from "@/lib/domain/types";
import { type DocumentInput, todayISO } from "@/lib/domain/validation";
import { CONDICIONES_COTIZACION } from "@/lib/legal";
import { getStore } from "@/lib/store";
import { MissingColumnError, UniqueViolationError } from "@/lib/store/types";
import { logActivity, newId, nowISO, UserError } from "./common";
import { updateQuote } from "./quotes";

const DIAS_VALIDEZ = 15;
export type Owner = Pick<QuoteDocument, "entity_type" | "entity_id">;

export const documentAdminPath = (d: Owner) => `/admin/${d.entity_type === "quote" ? "cotizaciones" : "pedidos"}/${d.entity_id}`;

/** Un pedido que viene de una cotización comparte sus documentos; uno creado a mano tiene los suyos. */
export const ownerOfOrder = (o: Order): Owner =>
  o.quote_id ? { entity_type: "quote", entity_id: o.quote_id } : { entity_type: "order", entity_id: o.id };

interface Subject {
  quote: Quote | null;
  order: Order | null;
}

async function getSubject({ entity_type, entity_id }: Owner): Promise<Subject> {
  const store = getStore();
  const [quote, order] =
    entity_type === "quote"
      ? await Promise.all([store.get("quotes", entity_id), store.findOne("orders", { quote_id: entity_id })])
      : [null, await store.get("orders", entity_id)];
  if (!quote && !order) throw new UserError("La cotización o el pedido ya no existe.");
  return { quote, order };
}

const isCancelled = (s: Subject) => s.quote?.status === "rechazada" || s.quote?.status === "cancelada" || s.order?.status === "cancelado";

const versions = ({ entity_type, entity_id }: Owner, limit?: number) =>
  getStore().list("quote_documents", { where: { entity_type, entity_id }, orderBy: [{ column: "version", ascending: false }], limit });

/** Versiones, de la más nueva a la más antigua, con su estado. null = falta correr la migración 000008. */
export async function listDocuments(owner: Owner) {
  try {
    const rows = await versions(owner);
    if (!rows.length) return [];
    const s = await getSubject(owner);
    const ctx = {
      ultimaEmitida: rows.find((d) => d.issued_at)?.version ?? 0,
      anulada: isCancelled(s),
      acordada: !!s.order || s.quote?.status === "aceptada",
      hoy: todayISO(),
    };
    return rows.map((d) => ({ ...d, estado: estadoDocumento(d, ctx) }));
  } catch (e) {
    if (e instanceof MissingColumnError) return null;
    throw e;
  }
}

export async function getDocument(id: string) {
  const row = await getStore().get("quote_documents", id);
  return row ? ((await listDocuments(row))?.find((d) => d.id === id) ?? null) : null;
}

/** Datos de partida: lo que pidió el cliente. El precio solo se llena si ya estaba registrado. */
async function initialData({ quote, order }: Subject) {
  const store = getStore();
  const productId = quote?.product_id ?? order?.product_id;
  const [product, [last]] = await Promise.all([
    productId ? store.get("products", productId) : null,
    store.list("quote_documents", { where: { issued_at: { not: null } }, orderBy: [{ column: "issued_at", ascending: false }], limit: 1 }),
  ]);
  const amount = order?.approved_amount ?? quote?.quoted_amount ?? null;
  const quantity = order?.quantity ?? quote?.quantity ?? 1;
  // El importe registrado es el total: solo se reparte por unidad si da centavos exactos.
  const exact = amount === null || Math.round(amount * 100) % quantity === 0;
  return {
    customer_name: order?.customer_name ?? quote!.name,
    customer_phone: order?.customer_phone ?? quote?.phone ?? null,
    customer_email: quote?.email ?? null,
    items: [
      {
        description: (product?.name ?? quote?.product_type ?? order!.description).slice(0, 400),
        quantity: exact ? quantity : 1,
        unit_price: amount === null ? (product?.price ?? 0) : exact ? Math.round((amount * 100) / quantity) / 100 : amount,
      },
    ],
    discount: 0,
    shipping: 0,
    deposit: 0,
    delivery_date: order?.due_date ?? quote?.desired_date ?? null,
    delivery: null,
    payment_terms: last?.payment_terms ?? null,
    notes: null,
    conditions: CONDICIONES_COTIZACION,
  };
}

/** Abre el borrador: el que ya existe, una copia de la última versión o uno nuevo con los datos del cliente. */
export async function startDocument(owner: Owner, actor: string): Promise<QuoteDocument> {
  const s = await getSubject(owner);
  if (isCancelled(s)) throw new UserError("Está rechazada o cancelada: cambia su estado antes de preparar una cotización.");
  try {
    const [last] = await versions(owner, 1);
    if (last && !last.issued_at) return last;
    const version = (last?.version ?? 0) + 1;
    const today = todayISO();
    const now = nowISO();
    const base = last ?? { entity_type: owner.entity_type, entity_id: owner.entity_id, ...(await initialData(s)) };
    return await getStore().insert("quote_documents", {
      ...base,
      id: newId(),
      number: `${s.quote?.code ?? s.order!.number}-${version}`,
      version,
      valid_until: last && last.valid_until >= today ? last.valid_until : todayISO(new Date(Date.now() + DIAS_VALIDEZ * 86400_000)),
      issued_at: null,
      created_by: actor,
      created_at: now,
      updated_at: now,
    });
  } catch (e) {
    if (e instanceof MissingColumnError) throw new UserError("Falta correr la migración 000008 en Supabase.");
    if (e instanceof UniqueViolationError) {
      const [again] = await versions(owner, 1); // doble clic: se usa el borrador que ganó
      if (again && !again.issued_at) return again;
    }
    throw e;
  }
}

async function getDraft(id: string) {
  const d = await getStore().get("quote_documents", id);
  if (!d) throw new UserError("Este borrador ya no existe.");
  if (d.issued_at) throw new UserError("Esta versión ya se emitió y no se puede cambiar. Crea una versión nueva.");
  return d;
}

/** Guarda el borrador y, si se pide, lo emite: desde ahí queda bloqueado. */
export async function saveDocument(id: string, input: DocumentInput, actor: string, issue: boolean) {
  const d = await getDraft(id);
  const s = await getSubject(d);
  const { total } = totales(input);
  if (issue) {
    if (isCancelled(s)) throw new UserError("Está rechazada o cancelada: no se puede emitir.");
    if (input.items.some((i) => i.unit_price <= 0)) throw new UserError("Escribe el precio de cada producto antes de emitir. Para un regalo, usa el descuento.", "items");
    if (total <= 0) throw new UserError("El total debe ser mayor que cero.", "items");
    if (input.valid_until < todayISO()) throw new UserError("La fecha de validez ya pasó.", "valid_until");
  }
  const now = nowISO();
  const row = await getStore().update("quote_documents", id, { ...input, updated_at: now, ...(issue ? { issued_at: now } : {}) });
  if (issue) {
    await logActivity(actor, "cotizacion.pdf", d.entity_type, d.entity_id, `Emitió la cotización ${d.number} por $${total.toFixed(2)}`);
    if (s.quote) {
      const status = s.quote.status === "nueva" || s.quote.status === "en_revision" ? "cotizada" : s.quote.status;
      await updateQuote(s.quote.id, { status, quoted_amount: total, internal_notes: s.quote.internal_notes, note: `Cotización ${d.number} emitida` }, actor);
    }
  }
  return row;
}

export async function discardDocument(id: string, actor: string) {
  const d = await getDraft(id);
  await getStore().remove("quote_documents", id);
  await logActivity(actor, "cotizacion.pdf", d.entity_type, d.entity_id, `Descartó el borrador ${d.number}`);
  return d;
}
