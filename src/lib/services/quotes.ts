import "server-only";
import { randomCode } from "@/lib/auth/crypto";
import type { Order, Quote, QuoteStatus } from "@/lib/domain/types";
import type { QuoteInput } from "@/lib/domain/validation";
import { getFiles } from "@/lib/files";
import { ImageError, processImage } from "@/lib/images";
import { getStore, UniqueViolationError } from "@/lib/store";
import { logActivity, newId, nowISO, removeTraces, UserError } from "./common";
import { type ConsentEvidence, recordConsents } from "./consents";
import { createOrderRecord } from "./orders";

export const MAX_QUOTE_FILES = 5;
export const MAX_QUOTE_FILE_BYTES = 8 * 1024 * 1024;

/** Revisa las fotos ANTES de guardar nada, para no dejar cotizaciones a medias. */
export async function prepareAttachments(files: File[]) {
  const valid = files.filter((f) => f && f.size > 0);
  if (valid.length > MAX_QUOTE_FILES) throw new UserError(`Puedes adjuntar como máximo ${MAX_QUOTE_FILES} fotos.`, "photos");
  const out = [];
  for (const f of valid) {
    try {
      const img = await processImage(Buffer.from(await f.arrayBuffer()), { maxBytes: MAX_QUOTE_FILE_BYTES, lg: 2000, sm: 400 });
      out.push({ name: f.name.slice(0, 120).toWellFormed(), ...img });
    } catch (e) {
      if (e instanceof ImageError) throw new UserError(`"${f.name.slice(0, 60)}": ${e.message}`, "photos");
      throw e;
    }
  }
  return out;
}

/** Guarda una solicitud de cotización. Una cotización NO es una venta confirmada. */
export async function createQuote(input: QuoteInput, files: File[], evidence: ConsentEvidence = { origin: "web", ip_hash: null, user_agent: null }): Promise<Quote> {
  const store = getStore();
  const attachments = await prepareAttachments(files);
  let productId = input.product_id;
  if (productId) {
    const p = await store.get("products", productId);
    if (!p || p.status !== "publicado") productId = null;
  }
  const now = nowISO();
  const { accept_terms: _t, accept_privacy: _p, ...data } = input;
  let quote: Quote | null = null;
  for (let attempt = 0; attempt < 5 && !quote; attempt++) {
    try {
      quote = await store.insert("quotes", {
        id: newId(),
        code: `COT-${randomCode(6)}`,
        contact_id: null,
        ...data,
        product_id: productId,
        consent_at: now,
        status: "nueva",
        quoted_amount: null,
        internal_notes: null,
        source: "web",
        created_at: now,
        updated_at: now,
      });
    } catch (e) {
      if (!(e instanceof UniqueViolationError)) throw e;
    }
  }
  if (!quote) throw new Error("No se pudo generar el código de la cotización");
  await recordConsents(quote, evidence, now);

  for (const a of attachments) {
    const id = newId();
    const key = `quotes/${quote.id}/${id}.webp`;
    await getFiles().put("private-uploads", key, a.lg, "image/webp");
    await store.insert("quote_attachments", {
      id,
      quote_id: quote.id,
      path: key,
      original_name: a.name,
      content_type: "image/webp",
      size_bytes: a.lg.length,
      width: a.width,
      height: a.height,
      created_at: now,
    });
  }
  await store.insert("status_history", {
    id: newId(),
    entity_type: "quote",
    entity_id: quote.id,
    from_status: null,
    to_status: "nueva",
    note: "Solicitud recibida desde la web",
    actor: "cliente",
    created_at: now,
  });
  await logActivity("cliente", "cotizacion.nueva", "quote", quote.id, `Nueva cotización ${quote.code} de ${quote.name}`);
  return quote;
}

export async function listQuotes(opts: { status?: QuoteStatus; q?: string } = {}) {
  return getStore().list("quotes", {
    where: opts.status ? { status: opts.status } : undefined,
    search: opts.q ? { columns: ["code", "name", "phone", "description", "product_type"], term: opts.q } : undefined,
    orderBy: [{ column: "created_at", ascending: false }],
  });
}

export async function getQuoteDetail(id: string) {
  const store = getStore();
  const quote = await store.get("quotes", id);
  if (!quote) return null;
  const [attachments, history, order, product] = await Promise.all([
    store.list("quote_attachments", { where: { quote_id: id }, orderBy: [{ column: "created_at" }] }),
    store.list("status_history", { where: { entity_type: "quote", entity_id: id }, orderBy: [{ column: "created_at", ascending: false }] }),
    store.findOne("orders", { quote_id: id }),
    quote.product_id ? store.get("products", quote.product_id) : null,
  ]);
  return { quote, attachments, history, order, product };
}

export async function updateQuote(
  id: string,
  input: { status: QuoteStatus; quoted_amount: number | null; internal_notes: string | null; note: string | null },
  actor: string,
) {
  const store = getStore();
  const current = await store.get("quotes", id);
  if (!current) throw new UserError("La cotización no existe.");
  const row = await store.update("quotes", id, {
    status: input.status,
    quoted_amount: input.quoted_amount,
    internal_notes: input.internal_notes,
    updated_at: nowISO(),
  });
  if (current.status !== input.status) {
    await store.insert("status_history", {
      id: newId(),
      entity_type: "quote",
      entity_id: id,
      from_status: current.status,
      to_status: input.status,
      note: input.note,
      actor,
      created_at: nowISO(),
    });
    await logActivity(actor, "cotizacion.estado", "quote", id, `${current.code}: ${current.status} → ${input.status}`);
  }
  return row;
}

/**
 * Convierte una cotización en pedido SIN DUPLICAR: si ya existe un pedido para esa cotización se
 * devuelve el existente. La base de datos refuerza esto con una restricción única en orders.quote_id.
 */
export async function convertQuoteToOrder(quoteId: string, actor: string): Promise<{ order: Order; created: boolean }> {
  const store = getStore();
  const quote = await store.get("quotes", quoteId);
  if (!quote) throw new UserError("La cotización no existe.");
  if (quote.status === "rechazada" || quote.status === "cancelada") {
    throw new UserError("No se puede crear un pedido de una cotización rechazada o cancelada.");
  }
  const existing = await store.findOne("orders", { quote_id: quoteId });
  if (existing) return { order: existing, created: false };
  let order: Order;
  try {
    order = await createOrderRecord(
      {
        quote_id: quote.id,
        contact_id: quote.contact_id,
        customer_name: quote.name,
        customer_phone: quote.phone,
        product_id: quote.product_id,
        description: quote.description,
        quantity: quote.quantity ?? 1,
        approved_amount: quote.quoted_amount,
        due_date: quote.desired_date,
        internal_notes: quote.internal_notes,
      },
      actor,
    );
  } catch (e) {
    if (e instanceof UniqueViolationError) {
      const again = await store.findOne("orders", { quote_id: quoteId });
      if (again) return { order: again, created: false };
    }
    throw e;
  }
  if (quote.status !== "aceptada") {
    await updateQuote(quoteId, { status: "aceptada", quoted_amount: quote.quoted_amount, internal_notes: quote.internal_notes, note: `Pedido ${order.number} creado` }, actor);
  }
  return { order, created: true };
}

/** Elimina la cotización con sus fotos, PDF e historial. La constancia de aceptación se conserva: no lleva nombre ni teléfono. */
export async function deleteQuote(id: string, actor: string) {
  const store = getStore();
  const quote = await store.get("quotes", id);
  if (!quote) throw new UserError("La cotización ya no existe.");
  const order = await store.findOne("orders", { quote_id: id });
  if (order) throw new UserError(`Primero elimina el pedido ${order.number}, que viene de esta cotización.`);
  const attachments = await store.list("quote_attachments", { where: { quote_id: id } });
  await getFiles().remove("private-uploads", attachments.map((a) => a.path));
  for (const a of attachments) await store.remove("quote_attachments", a.id);
  await removeTraces("quote", id);
  await store.remove("quotes", id);
  await logActivity(actor, "cotizacion.eliminar", "system", null, `Eliminó la cotización ${quote.code}`);
}

/** Archivo privado de una cotización (solo se entrega tras verificar al administrador). */
export async function getAttachmentFile(attachmentId: string) {
  const a = await getStore().get("quote_attachments", attachmentId);
  if (!a) return null;
  return getFiles().get("private-uploads", a.path);
}
