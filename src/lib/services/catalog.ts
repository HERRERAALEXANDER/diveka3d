import "server-only";
import type { Category, Product, ProductStatus } from "@/lib/domain/types";
import { slugify, type ProductInput } from "@/lib/domain/validation";
import { getStore, UniqueViolationError } from "@/lib/store";
import { logActivity, newId, nowISO, UserError } from "./common";
import { coverMap, listMedia, removeAllMedia } from "./media";

// ---------------- Categorías ----------------
export async function listCategories(onlyActive = false): Promise<Category[]> {
  return getStore().list("categories", {
    where: onlyActive ? { is_active: true } : undefined,
    orderBy: [{ column: "sort" }, { column: "name" }],
  });
}

export async function saveCategory(
  input: { name: string; description: string | null; sort: number; is_active: boolean },
  actor: string,
  id?: string,
) {
  const store = getStore();
  try {
    if (id) {
      const row = await store.update("categories", id, { ...input, slug: slugify(input.name) });
      await logActivity(actor, "categoria.editar", "category", id, `Editó la categoría ${input.name}`);
      return row;
    }
    const row = await store.insert("categories", {
      id: newId(),
      ...input,
      slug: slugify(input.name),
      created_at: nowISO(),
    });
    await logActivity(actor, "categoria.crear", "category", row.id, `Creó la categoría ${input.name}`);
    return row;
  } catch (e) {
    if (e instanceof UniqueViolationError) throw new UserError("Ya existe una categoría con ese nombre.", "name");
    throw e;
  }
}

export async function deleteCategory(id: string, actor: string) {
  const store = getStore();
  // Los productos y trabajos conservan su registro; solo quedan "sin categoría".
  for (const p of await store.list("products", { where: { category_id: id } })) await store.update("products", p.id, { category_id: null });
  for (const w of await store.list("works", { where: { category_id: id } })) await store.update("works", w.id, { category_id: null });
  await store.remove("categories", id);
  await logActivity(actor, "categoria.borrar", "category", id, "Borró una categoría");
}

// ---------------- Productos ----------------
async function uniqueSlug(table: "products" | "works", base: string, excludeId?: string) {
  const root = base || "item";
  for (let i = 0; i < 50; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    const hit = await getStore().findOne(table, { slug });
    if (!hit || hit.id === excludeId) return slug;
  }
  return `${root}-${newId().slice(0, 6)}`;
}
export { uniqueSlug };

/** Lo que ve el público: SOLO productos publicados. */
export async function listPublishedProducts(opts: { categorySlug?: string; q?: string; featured?: boolean; limit?: number } = {}) {
  const store = getStore();
  let categoryId: string | undefined;
  if (opts.categorySlug) {
    const cat = await store.findOne("categories", { slug: opts.categorySlug, is_active: true });
    if (!cat) return [];
    categoryId = cat.id;
  }
  const rows = await store.list("products", {
    where: {
      status: "publicado",
      ...(categoryId ? { category_id: categoryId } : {}),
      ...(opts.featured ? { is_featured: true } : {}),
    },
    search: opts.q ? { columns: ["name", "short_description", "description"], term: opts.q } : undefined,
    orderBy: [{ column: "is_featured", ascending: false }, { column: "published_at", ascending: false }],
    limit: opts.limit,
  });
  const covers = await coverMap("product", rows.map((r) => r.id));
  return rows.map((p) => ({ ...p, cover: covers[p.id] ?? null }));
}

export async function getPublishedProduct(slug: string) {
  const p = await getStore().findOne("products", { slug, status: "publicado" });
  if (!p) return null;
  const [images, category] = await Promise.all([
    listMedia("product", p.id),
    p.category_id ? getStore().get("categories", p.category_id) : null,
  ]);
  return { ...p, images, category };
}

export async function listProductsAdmin(opts: { q?: string; status?: ProductStatus; categoryId?: string } = {}) {
  const rows = await getStore().list("products", {
    where: { ...(opts.status ? { status: opts.status } : {}), ...(opts.categoryId ? { category_id: opts.categoryId } : {}) },
    search: opts.q ? { columns: ["name", "short_description", "description"], term: opts.q } : undefined,
    orderBy: [{ column: "updated_at", ascending: false }],
  });
  const covers = await coverMap("product", rows.map((r) => r.id));
  return rows.map((p) => ({ ...p, cover: covers[p.id] ?? null }));
}

export async function getProduct(id: string) {
  return getStore().get("products", id);
}

export async function createProduct(input: ProductInput, actor: string, opts: { is_sample?: boolean } = {}): Promise<Product> {
  const now = nowISO();
  const product: Product = {
    id: newId(),
    slug: await uniqueSlug("products", slugify(input.name)),
    ...input,
    is_sample: opts.is_sample ?? false,
    published_at: input.status === "publicado" ? now : null,
    created_at: now,
    updated_at: now,
  };
  const row = await getStore().insert("products", product);
  await logActivity(actor, "producto.crear", "product", row.id, `Creó el producto ${row.name}`);
  return row;
}

export async function updateProduct(id: string, input: ProductInput, actor: string): Promise<Product> {
  const store = getStore();
  const current = await store.get("products", id);
  if (!current) throw new UserError("El producto no existe.");
  const slug = current.name === input.name ? current.slug : await uniqueSlug("products", slugify(input.name), id);
  const row = await store.update("products", id, {
    ...input,
    slug,
    published_at: input.status === "publicado" ? current.published_at ?? nowISO() : current.published_at,
    updated_at: nowISO(),
  });
  await logActivity(actor, "producto.editar", "product", id, `Editó el producto ${row.name}`);
  return row;
}

export async function setProductStatus(id: string, status: ProductStatus, actor: string) {
  const store = getStore();
  const current = await store.get("products", id);
  if (!current) throw new UserError("El producto no existe.");
  const row = await store.update("products", id, {
    status,
    published_at: status === "publicado" ? current.published_at ?? nowISO() : current.published_at,
    updated_at: nowISO(),
  });
  await logActivity(actor, `producto.${status}`, "product", id, `Cambió ${row.name} a ${status}`);
  return row;
}

/** Solo se borra si no tiene cotizaciones ni pedidos; si los tiene, se debe ocultar (se conserva el historial). */
export async function deleteProduct(id: string, actor: string) {
  const store = getStore();
  const p = await store.get("products", id);
  if (!p) return;
  const refs = (await store.count("quotes", { product_id: id })) + (await store.count("orders", { product_id: id }));
  if (refs > 0) {
    throw new UserError("Este producto tiene cotizaciones o pedidos. No se borra para conservar el historial: usa \"Ocultar\".");
  }
  for (const w of await store.list("works", { where: { linked_product_id: id } })) await store.update("works", w.id, { linked_product_id: null });
  await removeAllMedia("product", id);
  await store.remove("products", id);
  await logActivity(actor, "producto.borrar", "product", id, `Borró el producto ${p.name}`);
}
