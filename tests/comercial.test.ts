import { beforeEach, describe, expect, it } from "vitest";
import { productInputSchema, quoteInputSchema, workInputSchema } from "@/lib/domain/validation";
import { createProduct } from "@/lib/services/catalog";
import { dashboardStats } from "@/lib/services/metrics";
import { getOrderTracking, setOrderStatus } from "@/lib/services/orders";
import { convertQuoteToOrder, createQuote, updateQuote } from "@/lib/services/quotes";
import { createWork, resolveReferenceWorks } from "@/lib/services/works";
import { trackingPath, verifyTracking } from "@/lib/tracking";
import { freshStore, validQuoteForm } from "./helpers/fixtures";

const ADMIN = "admin@diveka.test";

async function makeOrder() {
  const q = await createQuote(quoteInputSchema.parse({ ...validQuoteForm, phone: "0991112233" }), []);
  const { order } = await convertQuoteToOrder(q.id, ADMIN);
  return order;
}

beforeEach(() => freshStore());

describe("Seguimiento privado de pedidos", () => {
  it("el enlace firmado funciona y uno inventado o de otro pedido no", async () => {
    const a = await makeOrder();
    const [, , id, sig] = trackingPath(a.id).split("/");
    expect(verifyTracking(id, sig)).toBe(true);
    expect(verifyTracking(id, "A".repeat(24))).toBe(false);
    expect(verifyTracking("00000000-0000-4000-8000-000000000000", sig)).toBe(false);
    expect(verifyTracking("../../admin", sig)).toBe(false);
  });

  it("el cliente ve su estado e historial, pero nunca teléfono ni notas internas", async () => {
    const o = await makeOrder();
    await setOrderStatus(o.id, "confirmado", "NOTA INTERNA secreta", ADMIN);
    await setOrderStatus(o.id, "en_impresion", null, ADMIN);
    const t = await getOrderTracking(o.id);
    expect(t!.status).toBe("en_impresion");
    expect(t!.steps.map((s) => s.status)).toContain("confirmado");
    const json = JSON.stringify(t);
    expect(json).not.toContain("0991112233");
    expect(json).not.toContain("593991112233");
    expect(json).not.toContain("NOTA INTERNA");
    expect(json).not.toContain(ADMIN);
    expect(json).not.toContain("internal_notes");
  });
});

describe("Mi selección de trabajos", () => {
  it("solo acepta trabajos publicados, sin repetir y con máximo 10", async () => {
    const pub = await createWork(workInputSchema.parse({ title: "Trofeo azul", status: "publicado" }), ADMIN);
    await createWork(workInputSchema.parse({ title: "Borrador secreto", status: "oculto" }), ADMIN);
    const refs = await resolveReferenceWorks([pub.slug, pub.slug, "borrador-secreto", "no-existe", "<script>", ...Array(20).fill(pub.slug)]);
    expect(refs).toEqual([{ slug: pub.slug, title: "Trofeo azul" }]);
  });
});

describe("Indicadores del panel", () => {
  it("cuenta aceptadas, entregados, pedidas desde el catálogo y productos más solicitados", async () => {
    const p = await createProduct(productInputSchema.parse({ name: "Porta llaves", availability: "bajo_pedido", status: "publicado" }), ADMIN);
    const q1 = await createQuote(quoteInputSchema.parse({ ...validQuoteForm, product_id: p.id }), []);
    await createQuote(quoteInputSchema.parse({ ...validQuoteForm, product_id: p.id }), []);
    await createQuote(quoteInputSchema.parse(validQuoteForm), []);
    await updateQuote(q1.id, { status: "aceptada", quoted_amount: null, internal_notes: null, note: null }, ADMIN);
    const { order } = await convertQuoteToOrder(q1.id, ADMIN);
    await setOrderStatus(order.id, "entregado", null, ADMIN);
    const s = await dashboardStats(30);
    expect(s.quotesFromCatalog).toBe(2);
    expect(s.acceptedQuotes).toBeGreaterThanOrEqual(1);
    expect(s.deliveredOrders).toBe(1);
    expect(s.topProducts[0]).toMatchObject({ name: "Porta llaves", count: 2 });
  });
});
