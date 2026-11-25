import { beforeEach, describe, expect, it } from "vitest";
import { productInputSchema, quoteInputSchema, workInputSchema } from "@/lib/domain/validation";
import {
  createProduct,
  deleteProduct,
  getPublishedProduct,
  listPublishedProducts,
  setProductStatus,
  updateProduct,
} from "@/lib/services/catalog";
import { addImages, listMedia } from "@/lib/services/media";
import { deleteOrder, getOrderDetail, setOrderStatus } from "@/lib/services/orders";
import { convertQuoteToOrder, createQuote, deleteQuote, getQuoteDetail, updateQuote } from "@/lib/services/quotes";
import { startDocument } from "@/lib/services/documents";
import { createWork, listPublishedWorks } from "@/lib/services/works";
import { freshStore, fakeImage, pngFile, storageFiles, validQuoteForm } from "./helpers/fixtures";

const ADMIN = "admin@diveka.test";
const product = (over: Record<string, string> = {}) =>
  productInputSchema.parse({ name: "Llavero dragón", availability: "bajo_pedido", status: "publicado", ...over });

beforeEach(() => {
  freshStore();
});

describe("1-2. Catálogo público", () => {
  it("un visitante ve los productos publicados", async () => {
    await createProduct(product(), ADMIN);
    const list = await listPublishedProducts();
    expect(list.map((p) => p.name)).toEqual(["Llavero dragón"]);
    expect(await getPublishedProduct(list[0].slug)).not.toBeNull();
  });

  it("los productos ocultos y en borrador NO aparecen, ni por lista ni por enlace directo", async () => {
    const hidden = await createProduct(product({ name: "Secreto", status: "oculto" }), ADMIN);
    const draft = await createProduct(product({ name: "Borrador", status: "borrador" }), ADMIN);
    const visible = await createProduct(product({ name: "Visible" }), ADMIN);
    const names = (await listPublishedProducts()).map((p) => p.name);
    expect(names).toEqual(["Visible"]);
    expect(await getPublishedProduct(hidden.slug)).toBeNull();
    expect(await getPublishedProduct(draft.slug)).toBeNull();
    await setProductStatus(visible.id, "oculto", ADMIN);
    expect(await listPublishedProducts()).toHaveLength(0);
  });

  it("buscar y filtrar por categoría", async () => {
    await createProduct(product({ name: "Maceta geométrica" }), ADMIN);
    await createProduct(product({ name: "Llavero gato" }), ADMIN);
    expect((await listPublishedProducts({ q: "maceta" })).map((p) => p.name)).toEqual(["Maceta geométrica"]);
    expect(await listPublishedProducts({ categorySlug: "no-existe" })).toEqual([]);
  });
});

describe("3. Trabajos realizados vs productos disponibles", () => {
  it("son registros separados y un trabajo solo enlaza a productos publicados", async () => {
    const p = await createProduct(product(), ADMIN);
    const hiddenP = await createProduct(product({ name: "Oculto", status: "oculto" }), ADMIN);
    await createWork(workInputSchema.parse({ title: "Trofeo para club", status: "publicado", linked_product_id: p.id }), ADMIN);
    await createWork(workInputSchema.parse({ title: "Pieza única", status: "publicado", linked_product_id: hiddenP.id }), ADMIN);
    await createWork(workInputSchema.parse({ title: "No visible", status: "oculto" }), ADMIN);
    const works = await listPublishedWorks();
    expect(works.map((w) => w.title).sort()).toEqual(["Pieza única", "Trofeo para club"]);
    expect(works.find((w) => w.title === "Trofeo para club")?.linkedProduct?.id).toBe(p.id);
    expect(works.find((w) => w.title === "Pieza única")?.linkedProduct).toBeNull();
    // Los trabajos NO aparecen en el catálogo de productos.
    expect((await listPublishedProducts()).map((x) => x.name)).toEqual(["Llavero dragón"]);
  });
});

describe("4-6. Cotizaciones", () => {
  it("4. guarda una cotización válida con código único y estado Nueva", async () => {
    const input = quoteInputSchema.parse(validQuoteForm);
    expect(input.phone).toBe("+593991234567");
    const q = await createQuote(input, []);
    expect(q.code).toMatch(/^COT-[A-Z0-9]{6}$/);
    expect(q.status).toBe("nueva");
    const detail = await getQuoteDetail(q.id);
    expect(detail?.history[0].to_status).toBe("nueva");
    const q2 = await createQuote(input, []);
    expect(q2.code).not.toBe(q.code);
  });

  it("5. rechaza formularios incorrectos con mensajes claros", () => {
    const bad = quoteInputSchema.safeParse({ ...validQuoteForm, name: "", phone: "123", description: "corto", accept_terms: "", accept_privacy: "" });
    expect(bad.success).toBe(false);
    const fields = Object.fromEntries(bad.error!.issues.map((i) => [i.path[0], i.message]));
    expect(fields.name).toMatch(/nombre/i);
    expect(fields.phone).toMatch(/no válido/i);
    expect(fields.description).toMatch(/10 caracteres/);
    expect(fields.accept_terms).toMatch(/términos/i);
    expect(fields.accept_privacy).toMatch(/privacidad/i);
    expect(quoteInputSchema.safeParse({ ...validQuoteForm, accept_privacy: undefined }).success).toBe(false);
    expect(quoteInputSchema.safeParse({ ...validQuoteForm, accept_terms: undefined }).success).toBe(false);
    expect(quoteInputSchema.safeParse({ ...validQuoteForm, preferred_channel: "correo", email: "" }).success).toBe(false);
    expect(quoteInputSchema.safeParse({ ...validQuoteForm, quantity: "-3" }).success).toBe(false);
    expect(quoteInputSchema.safeParse({ ...validQuoteForm, desired_date: "2000-01-01" }).success).toBe(false);
  });

  it("6. adjunta fotos válidas en el almacén PRIVADO, reducidas y sin metadatos", async () => {
    const before = storageFiles("private-uploads").length;
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), [await pngFile("ref.png", 4000, 3000)]);
    const detail = await getQuoteDetail(q.id);
    expect(detail?.attachments).toHaveLength(1);
    const a = detail!.attachments[0];
    expect(a.content_type).toBe("image/webp");
    expect(Math.max(a.width, a.height)).toBeLessThanOrEqual(2000);
    expect(storageFiles("private-uploads").length).toBe(before + 1);
    expect(storageFiles("public-media").some((f) => f.includes(q.id))).toBe(false);
  });

  it("6. rechaza archivos que no son imágenes y demasiados archivos, sin guardar nada", async () => {
    await expect(createQuote(quoteInputSchema.parse(validQuoteForm), [fakeImage()])).rejects.toThrow(/no es una imagen/);
    const six = await Promise.all(Array.from({ length: 6 }, (_, i) => pngFile(`f${i}.png`, 50, 50)));
    await expect(createQuote(quoteInputSchema.parse(validQuoteForm), six)).rejects.toThrow(/máximo 5/);
    const { getStore } = await import("@/lib/store");
    expect(await getStore().count("quotes")).toBe(0);
  });
});

describe("8. Administración de productos", () => {
  it("crea, modifica, publica y añade fotos", async () => {
    const p = await createProduct(product({ status: "borrador" }), ADMIN);
    expect(p.published_at).toBeNull();
    const edited = await updateProduct(p.id, product({ name: "Llavero dragón rojo", status: "publicado", price: "4.5" }), ADMIN);
    expect(edited.name).toBe("Llavero dragón rojo");
    expect(edited.slug).toBe("llavero-dragon-rojo");
    expect(edited.price).toBe(4.5);
    expect(edited.published_at).not.toBeNull();
    const res = await addImages("product", p.id, [await pngFile(), fakeImage("malo.jpg")], ADMIN, null);
    expect(res.added).toBe(1);
    expect(res.errors[0]).toMatch(/malo\.jpg/);
    const imgs = await listMedia("product", p.id);
    expect(imgs[0].url_lg).toMatch(/^\/media\/product\/.+-lg\.webp$/);
    expect(imgs[0].width).toBeLessThanOrEqual(1600);
  });

  it("no borra un producto con cotizaciones: obliga a ocultarlo y conserva el historial", async () => {
    const p = await createProduct(product(), ADMIN);
    await createQuote(quoteInputSchema.parse({ ...validQuoteForm, product_id: p.id }), []);
    await expect(deleteProduct(p.id, ADMIN)).rejects.toThrow(/Ocultar/);
    await setProductStatus(p.id, "oculto", ADMIN);
    const { getStore } = await import("@/lib/store");
    const q = await getStore().findOne("quotes", { product_id: p.id });
    expect(q).not.toBeNull();
  });

  it("el precio nunca se inventa: queda vacío si el administrador no lo escribe", () => {
    expect(product().price).toBeNull();
    expect(productInputSchema.safeParse({ name: "X1", availability: "disponible", status: "publicado", price: "abc" }).success).toBe(false);
  });
});

describe("9-10. Pedidos", () => {
  it("9. una cotización se convierte en pedido SIN duplicarse", async () => {
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), []);
    await updateQuote(q.id, { status: "cotizada", quoted_amount: 25, internal_notes: null, note: null }, ADMIN);
    const first = await convertQuoteToOrder(q.id, ADMIN);
    const second = await convertQuoteToOrder(q.id, ADMIN);
    const third = await Promise.all([convertQuoteToOrder(q.id, ADMIN), convertQuoteToOrder(q.id, ADMIN)]);
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(new Set([first.order.id, second.order.id, ...third.map((t) => t.order.id)]).size).toBe(1);
    expect(first.order.number).toMatch(/^PED-\d{4}-0001$/);
    expect(first.order.approved_amount).toBe(25);
    expect((await getQuoteDetail(q.id))?.quote.status).toBe("aceptada");
    const { getStore } = await import("@/lib/store");
    expect(await getStore().count("orders")).toBe(1);
  });

  it("no crea pedidos de cotizaciones rechazadas", async () => {
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), []);
    await updateQuote(q.id, { status: "rechazada", quoted_amount: null, internal_notes: null, note: null }, ADMIN);
    await expect(convertQuoteToOrder(q.id, ADMIN)).rejects.toThrow(/rechazada/);
  });

  it("10. los estados de pedido se actualizan y quedan en el historial", async () => {
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), []);
    const { order } = await convertQuoteToOrder(q.id, ADMIN);
    for (const s of ["confirmado", "en_impresion", "listo", "entregado"] as const) await setOrderStatus(order.id, s, null, ADMIN);
    const d = await getOrderDetail(order.id);
    expect(d?.order.status).toBe("entregado");
    expect(d?.order.delivered_at).not.toBeNull();
    expect(d?.history.map((h) => h.to_status)).toEqual(["entregado", "listo", "en_impresion", "confirmado", "pendiente_confirmar"]);
  });
});

describe("Eliminar cotizaciones y pedidos", () => {
  it("borra fotos, PDF, historial y actividad de esa persona, y nada de las demás", async () => {
    const store = freshStore();
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), [await pngFile()]);
    const otra = await createQuote(quoteInputSchema.parse({ ...validQuoteForm, name: "Otra Persona" }), [await pngFile()]);
    await startDocument({ entity_type: "quote", entity_id: q.id }, ADMIN);
    const { order } = await convertQuoteToOrder(q.id, ADMIN);
    await expect(deleteQuote(q.id, ADMIN)).rejects.toThrow(order.number); // primero el pedido
    const fotos = () => storageFiles("private-uploads").filter((f) => f.includes(q.id) || f.includes(otra.id));
    expect(fotos()).toHaveLength(2);
    await deleteOrder(order.id, ADMIN);
    await deleteQuote(q.id, ADMIN);
    expect(await getQuoteDetail(q.id)).toBeNull();
    expect(fotos().every((f) => f.includes(otra.id))).toBe(true);
    for (const t of ["quote_documents", "status_history", "activity_log"] as const) {
      expect(JSON.stringify(await store.list(t, {})), t).not.toMatch(new RegExp(`${q.id}|${order.id}|María Pérez`));
    }
    expect((await getQuoteDetail(otra.id))!.attachments).toHaveLength(1);
    await expect(deleteQuote(q.id, ADMIN)).rejects.toThrow("ya no existe");
    await expect(deleteOrder(order.id, ADMIN)).rejects.toThrow("ya no existe");
  });
});
