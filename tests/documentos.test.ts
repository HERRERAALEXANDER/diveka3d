import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as pdfPublico } from "@/app/(public)/cotizacion/[id]/[firma]/route";
import { estadoDocumento, totales } from "@/lib/domain/cotizacion";
import { documentInputSchema, fieldErrors, quoteInputSchema } from "@/lib/domain/validation";
import { arte } from "@/lib/cotizacion-arte";
import { cotizacionPdf } from "@/lib/cotizacion-pdf";
import { discardDocument, getDocument, listDocuments, ownerOfOrder, saveDocument, startDocument } from "@/lib/services/documents";
import { createOrderRecord, setOrderStatus } from "@/lib/services/orders";
import { convertQuoteToOrder, createQuote, getQuoteDetail, updateQuote } from "@/lib/services/quotes";
import { DEFAULT_SETTINGS } from "@/lib/services/settings";
import { getStore } from "@/lib/store";
import { documentPath, trackingPath, verifyDocument } from "@/lib/tracking";
import { freshStore, validQuoteForm } from "./helpers/fixtures";

const ADMIN = "admin@diveka.test";
const nuevaCotizacion = () => createQuote(quoteInputSchema.parse(validQuoteForm), []);
const formulario = (over: Record<string, string> = {}) => ({
  customer_name: "María Pérez",
  customer_phone: "0991234567",
  customer_email: "",
  items: JSON.stringify([{ description: "Llavero con logo", quantity: "10", unit_price: "1,50" }]),
  discount: "",
  shipping: "",
  deposit: "",
  delivery_date: "",
  delivery: "",
  payment_terms: "Transferencia",
  valid_until: "2099-12-31",
  notes: "",
  conditions: "Condiciones de prueba suficientes.",
  ...over,
});
const datos = (over: Record<string, string> = {}) => documentInputSchema.parse(formulario(over));
const errores = (over: Record<string, string>) => {
  const r = documentInputSchema.safeParse(formulario(over));
  return r.success ? {} : fieldErrors(r.error);
};
const abrir = (path: string) => {
  const [, , id, firma] = path.split("/");
  return pdfPublico(new Request("http://x.test"), { params: Promise.resolve({ id, firma }) });
};

beforeEach(() => {
  freshStore();
});

describe("Cotización en PDF: cuentas y validación", () => {
  it("suma en centavos, con descuento, envío y anticipo", () => {
    const t = totales({ items: [{ description: "a", quantity: 3, unit_price: 0.1 }, { description: "b", quantity: 1, unit_price: 19.99 }], discount: 0.29, shipping: 3.5, deposit: 10 });
    expect(t).toEqual({ subtotal: 20.29, total: 23.5, saldo: 13.5 });
  });

  it("rechaza lo que daría un total imposible o un documento vacío", () => {
    expect(errores({ deposit: "15.01" }).deposit).toBeDefined();
    expect(errores({ discount: "20" }).discount).toBeDefined();
    for (const items of ["", "{", "[]", "null", '[{"description":"x"}]', '[{"description":"Pieza","quantity":"1.5","unit_price":"1"}]', '[{"description":"Pieza","quantity":"10000","unit_price":"100000"}]'])
      expect(errores({ items }).items, items).toBeDefined();
    for (const valid_until of ["", "2026-99-99", "2026-02-31", "hoy"]) expect(errores({ valid_until }).valid_until, valid_until).toBeDefined();
    expect(errores({ delivery_date: "2026-02-31" }).delivery_date).toBeDefined();
    expect(errores({ customer_phone: "123" }).customer_phone).toBeDefined();
    expect(errores({})).toEqual({});
  });

  it("el estado se calcula solo", () => {
    const ctx = { ultimaEmitida: 2, anulada: false, acordada: false, hoy: "2026-11-25" };
    const d = { issued_at: "2026-11-20T00:00:00Z", version: 2, valid_until: "2026-11-25" };
    expect(estadoDocumento(d, ctx)).toBe("vigente"); // el último día todavía vale
    expect(estadoDocumento({ ...d, valid_until: "2026-11-24" }, ctx)).toBe("vencida");
    expect(estadoDocumento({ ...d, valid_until: "2026-11-24" }, { ...ctx, acordada: true })).toBe("vigente");
    expect(estadoDocumento({ ...d, version: 1 }, ctx)).toBe("reemplazada");
    expect(estadoDocumento(d, { ...ctx, anulada: true })).toBe("anulada");
    expect(estadoDocumento({ ...d, issued_at: null }, ctx)).toBe("borrador");
  });
});

describe("Cotización en PDF: versiones", () => {
  it("el borrador se edita, la emitida se bloquea y editar crea otra versión sin tocar la anterior", async () => {
    const q = await nuevaCotizacion();
    const owner = { entity_type: "quote", entity_id: q.id } as const;
    const v1 = await startDocument(owner, ADMIN);
    expect([v1.number, v1.customer_name, v1.items[0].quantity]).toEqual([`${q.code}-1`, "María Pérez", 10]);
    expect((await startDocument(owner, ADMIN)).id).toBe(v1.id); // no duplica borradores
    await saveDocument(v1.id, datos(), ADMIN, false);
    await saveDocument(v1.id, datos(), ADMIN, true);
    await expect(saveDocument(v1.id, datos({ customer_name: "Otra" }), ADMIN, false)).rejects.toThrow("ya se emitió");
    await expect(discardDocument(v1.id, ADMIN)).rejects.toThrow("ya se emitió");
    expect((await getQuoteDetail(q.id))!.quote).toMatchObject({ status: "cotizada", quoted_amount: 15 });

    const v2 = await startDocument(owner, ADMIN);
    expect([v2.number, v2.payment_terms, v2.issued_at]).toEqual([`${q.code}-2`, "Transferencia", null]);
    expect((await getDocument(v1.id))!.estado).toBe("vigente"); // un borrador no reemplaza a lo enviado
    await saveDocument(v2.id, datos({ discount: "5" }), ADMIN, true);
    expect((await listDocuments(owner))!.map((d) => [d.version, d.estado, totales(d).total])).toEqual([[2, "vigente", 10], [1, "reemplazada", 15]]);
    const { order } = await convertQuoteToOrder(q.id, ADMIN);
    expect(order.approved_amount).toBe(10);
    expect(ownerOfOrder(order)).toEqual(owner);
  });

  it("no se emite sin precio, vencida ni si la solicitud está cancelada", async () => {
    const q = await nuevaCotizacion();
    const owner = { entity_type: "quote", entity_id: q.id } as const;
    const d = await startDocument(owner, ADMIN);
    const sinPrecio = JSON.stringify([{ description: "Pieza", quantity: "1", unit_price: "" }]);
    await expect(saveDocument(d.id, datos({ items: sinPrecio }), ADMIN, true)).rejects.toThrow("precio");
    await expect(saveDocument(d.id, datos({ valid_until: "2020-01-01" }), ADMIN, true)).rejects.toThrow("validez");
    await expect(saveDocument(d.id, datos({ discount: "15" }), ADMIN, true)).rejects.toThrow("mayor que cero");
    await updateQuote(q.id, { status: "cancelada", quoted_amount: null, internal_notes: null, note: null }, ADMIN);
    await expect(saveDocument(d.id, datos(), ADMIN, true)).rejects.toThrow("cancelada");
    await discardDocument(d.id, ADMIN);
    await expect(startDocument(owner, ADMIN)).rejects.toThrow("cancelada");
  });

  it("un cliente que llegó por WhatsApp (pedido a mano) también tiene su PDF", async () => {
    const o = await createOrderRecord({ quote_id: null, contact_id: null, customer_name: "Luis Mora", customer_phone: "+593991234567", product_id: null, description: "Trofeo", quantity: 3, approved_amount: 10, due_date: null, internal_notes: "secreto" }, ADMIN);
    const d = await startDocument(ownerOfOrder(o), ADMIN);
    expect(d.number).toBe(`${o.number}-1`);
    expect(d.items).toEqual([{ description: "Trofeo", quantity: 1, unit_price: 10 }]); // 10 / 3 no da centavos exactos
    expect(JSON.stringify(d)).not.toContain("secreto");
    await saveDocument(d.id, datos(), ADMIN, true);
    await setOrderStatus(o.id, "cancelado", null, ADMIN);
    expect((await getDocument(d.id))!.estado).toBe("anulada");
  });

  it("doble clic: las dos peticiones terminan en el mismo borrador", async () => {
    const q = await nuevaCotizacion();
    const owner = { entity_type: "quote", entity_id: q.id } as const;
    const [a, b] = await Promise.all([startDocument(owner, ADMIN), startDocument(owner, ADMIN)]);
    expect(a.id).toBe(b.id);
    expect(await getStore().count("quote_documents")).toBe(1);
  });
});

describe("Cotización en PDF: enlace del cliente", () => {
  it("solo abre con su firma y solo si fue emitida", async () => {
    const q = await nuevaCotizacion();
    const d = await startDocument({ entity_type: "quote", entity_id: q.id }, ADMIN);
    const path = documentPath(d.id);
    expect((await abrir(path)).status).toBe(404); // borrador
    await saveDocument(d.id, datos(), ADMIN, true);
    const res = await abrir(path);
    expect([res.status, res.headers.get("content-type"), res.headers.get("cache-control"), res.headers.get("x-robots-tag")]).toEqual([200, "application/pdf", "private, no-store", "noindex, nofollow"]);
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 5).toString()).toBe("%PDF-");
    expect((await abrir(path.slice(0, -1) + (path.endsWith("A") ? "B" : "A"))).status).toBe(404);
    expect(verifyDocument(d.id, trackingPath(d.id).split("/")[3])).toBe(false); // la firma de un pedido no sirve aquí
    expect((await abrir(documentPath("11111111-1111-1111-1111-111111111111"))).status).toBe(404);
  });

  it("dibuja el logo y la marca de agua; un logo dañado no impide cotizar", async () => {
    const q = await nuevaCotizacion();
    const d = await startDocument({ entity_type: "quote", entity_id: q.id }, ADMIN);
    const png = await sharp({ create: { width: 80, height: 60, channels: 4, background: { r: 40, g: 90, b: 120, alpha: 0.5 } } }).png().toBuffer();
    const { marca } = await arte(png);
    const { channels } = await sharp(marca!).stats();
    expect(channels[0].mean).toBeGreaterThan(channels[2].mean * 1.5); // dorada, no gris
    for (const logo of [png, Buffer.from("no es una imagen")])
      expect((await cotizacionPdf(d, { settings: DEFAULT_SETTINGS, logo, siteUrl: "https://diveka.test", estado: "vigente" })).length).toBeGreaterThan(5000);
  });

  it("emojis, otros alfabetos y textos larguísimos no rompen el PDF", async () => {
    const q = await nuevaCotizacion();
    const d = await startDocument({ entity_type: "quote", entity_id: q.id }, ADMIN);
    const items = Array.from({ length: 20 }, (_, i) => ({ description: `${i} 🎁 Ñandú “grabado” – 日本 ō ${"x".repeat(300)}`, quantity: 1, unit_price: 5 }));
    const doc = { ...d, items, customer_name: "Ñusta 😀 Ōkami", conditions: "Línea larga. ".repeat(220), notes: "a\tb\r\nc", issued_at: "2026-11-25T12:00:00Z" };
    for (const estado of ["vigente", "borrador", "reemplazada", "vencida", "anulada"] as const) {
      const pdf = await PDFDocument.load(await cotizacionPdf(doc, { settings: DEFAULT_SETTINGS, logo: null, siteUrl: "https://diveka.test", estado }));
      expect(pdf.getPageCount()).toBeGreaterThan(1);
    }
  });
});
