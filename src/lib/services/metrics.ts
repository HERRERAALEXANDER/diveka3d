import "server-only";
import type { PageView } from "@/lib/domain/types";
import { ORDER_IN_PRODUCTION, ORDER_PENDING } from "@/lib/domain/labels";
import { todayISO } from "@/lib/domain/validation";
import { getStore, UniqueViolationError } from "@/lib/store";
import { newId } from "./common";

const ALLOWED_KINDS: PageView["kind"][] = ["view", "whatsapp_click", "instagram_click", "tiktok_click"];

const FIXED_PAGES = new Set(["/", "/catalogo", "/trabajos", "/personaliza", "/contacto", "/privacidad", "/terminos", "/cookies", "/reembolsos"]);

/** Solo se cuentan páginas que existen: las fijas y los productos/trabajos publicados. */
async function isPublicPage(path: string): Promise<boolean> {
  if (FIXED_PAGES.has(path)) return true;
  const m = path.match(/^\/(catalogo|trabajos)\/([a-z0-9-]{1,80})$/);
  if (!m) return false;
  const row = m[1] === "catalogo"
    ? await getStore().findOne("products", { slug: m[2], status: "publicado" })
    : await getStore().findOne("works", { slug: m[2], status: "publicado" });
  return !!row;
}

/** Contador simple y respetuoso de la privacidad: cuenta visitas por página y día, sin datos personales. */
export async function track(path: string, kind: PageView["kind"]) {
  if (!ALLOWED_KINDS.includes(kind)) return;
  const clean = path.split("?")[0].slice(0, 120);
  if (!/^\/[a-z0-9\-/]*$/i.test(clean) || clean.startsWith("/admin")) return;
  if (!(await isPublicPage(clean))) return;
  const store = getStore();
  const day = todayISO();
  const existing = await store.findOne("page_views", { day, path: clean, kind });
  if (existing) {
    await store.update("page_views", existing.id, { count: existing.count + 1 });
    return;
  }
  try {
    await store.insert("page_views", { id: newId(), day, path: clean, kind, count: 1 });
  } catch (e) {
    if (!(e instanceof UniqueViolationError)) throw e;
    const again = await store.findOne("page_views", { day, path: clean, kind });
    if (again) await store.update("page_views", again.id, { count: again.count + 1 });
  }
}

export async function dashboardStats(days = 30) {
  const store = getStore();
  const since = todayISO(new Date(Date.now() - (days - 1) * 86400_000));
  const sinceTs = new Date(Date.now() - days * 86400_000).toISOString();
  const [views, newQuotes, quotesPeriod, ordersPeriod, pending, production, published, activity, recentQuotes] = await Promise.all([
    store.list("page_views", { where: { day: { gte: since } } }),
    store.count("quotes", { status: "nueva" }),
    store.count("quotes", { created_at: { gte: sinceTs } }),
    store.count("orders", { created_at: { gte: sinceTs } }),
    store.count("orders", { status: { in: ORDER_PENDING } }),
    store.count("orders", { status: { in: ORDER_IN_PRODUCTION } }),
    store.count("products", { status: "publicado" }),
    store.list("activity_log", { orderBy: [{ column: "created_at", ascending: false }], limit: 10 }),
    store.list("quotes", { where: { status: "nueva" }, orderBy: [{ column: "created_at", ascending: false }], limit: 5 }),
  ]);
  // Indicadores comerciales del periodo (todos MEDIDOS con datos reales del sistema).
  const [quotesRows, delivered, products] = await Promise.all([
    store.list("quotes", { where: { created_at: { gte: sinceTs } } }),
    store.count("orders", { status: "entregado", updated_at: { gte: sinceTs } }),
    store.list("products"),
  ]);
  const accepted = quotesRows.filter((q) => q.status === "aceptada").length;
  const fromCatalog = quotesRows.filter((q) => q.product_id).length;
  const byProduct = new Map<string, number>();
  for (const q of quotesRows) if (q.product_id) byProduct.set(q.product_id, (byProduct.get(q.product_id) ?? 0) + 1);
  const topProducts = [...byProduct.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 5)
    .map(([id, n]) => ({ id, name: products.find((p) => p.id === id)?.name ?? "Producto borrado", count: n }));
  const sum = (k: PageView["kind"]) => views.filter((v) => v.kind === k).reduce((s, v) => s + v.count, 0);
  const visits = sum("view");
  return {
    days,
    visits,
    whatsappClicks: sum("whatsapp_click"),
    socialClicks: sum("instagram_click") + sum("tiktok_click"),
    quotesPeriod,
    ordersPeriod,
    // Conversión: de cada 100 visitas, cuántas pidieron cotización; de cada cotización, cuántas fueron pedido.
    visitToQuote: visits ? (quotesPeriod / visits) * 100 : null,
    quoteToOrder: quotesPeriod ? (ordersPeriod / quotesPeriod) * 100 : null,
    newQuotes,
    acceptedQuotes: accepted,
    deliveredOrders: delivered,
    quotesFromCatalog: fromCatalog,
    topProducts,
    pendingOrders: pending,
    inProduction: production,
    publishedProducts: published,
    activity,
    recentQuotes,
  };
}
