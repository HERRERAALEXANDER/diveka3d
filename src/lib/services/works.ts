import "server-only";
import type { Work } from "@/lib/domain/types";
import { slugify, type WorkInput } from "@/lib/domain/validation";
import { getStore } from "@/lib/store";
import { uniqueSlug } from "./catalog";
import { logActivity, newId, nowISO, UserError } from "./common";
import { coverMap, listMedia, removeAllMedia } from "./media";

/** TRABAJO REALIZADO = ejemplo de portafolio. No es una oferta de venta. */
export async function listPublishedWorks(opts: { categorySlug?: string; featured?: boolean; limit?: number } = {}) {
  const store = getStore();
  let categoryId: string | undefined;
  if (opts.categorySlug) {
    const cat = await store.findOne("categories", { slug: opts.categorySlug, is_active: true });
    if (!cat) return [];
    categoryId = cat.id;
  }
  const rows = await store.list("works", {
    where: { status: "publicado", ...(categoryId ? { category_id: categoryId } : {}), ...(opts.featured ? { is_featured: true } : {}) },
    orderBy: [{ column: "is_featured", ascending: false }, { column: "created_at", ascending: false }],
    limit: opts.limit,
  });
  const covers = await coverMap("work", rows.map((r) => r.id));
  // Solo se enlaza al producto si ese producto está publicado.
  const linkedIds = rows.map((r) => r.linked_product_id).filter((x): x is string => !!x);
  const linked = linkedIds.length
    ? await store.list("products", { where: { id: { in: linkedIds }, status: "publicado" } })
    : [];
  return rows.map((w) => ({
    ...w,
    cover: covers[w.id] ?? null,
    linkedProduct: linked.find((p) => p.id === w.linked_product_id) ?? null,
  }));
}

export async function getPublishedWork(slug: string) {
  const w = await getStore().findOne("works", { slug, status: "publicado" });
  if (!w) return null;
  const images = await listMedia("work", w.id);
  const linked = w.linked_product_id ? await getStore().findOne("products", { id: w.linked_product_id, status: "publicado" }) : null;
  return { ...w, images, linkedProduct: linked };
}

export async function listWorksAdmin() {
  const rows = await getStore().list("works", { orderBy: [{ column: "updated_at", ascending: false }] });
  const covers = await coverMap("work", rows.map((r) => r.id));
  return rows.map((w) => ({ ...w, cover: covers[w.id] ?? null }));
}

export async function getWork(id: string) {
  return getStore().get("works", id);
}

export async function createWork(input: WorkInput, actor: string, opts: { is_sample?: boolean } = {}): Promise<Work> {
  const now = nowISO();
  const row = await getStore().insert("works", {
    id: newId(),
    slug: await uniqueSlug("works", slugify(input.title)),
    ...input,
    is_sample: opts.is_sample ?? false,
    created_at: now,
    updated_at: now,
  });
  await logActivity(actor, "trabajo.crear", "work", row.id, `Creó el trabajo ${row.title}`);
  return row;
}

export async function updateWork(id: string, input: WorkInput, actor: string) {
  const store = getStore();
  const current = await store.get("works", id);
  if (!current) throw new UserError("El trabajo no existe.");
  const slug = current.title === input.title ? current.slug : await uniqueSlug("works", slugify(input.title), id);
  const row = await store.update("works", id, { ...input, slug, updated_at: nowISO() });
  await logActivity(actor, "trabajo.editar", "work", id, `Editó el trabajo ${row.title}`);
  return row;
}

export async function deleteWork(id: string, actor: string) {
  const store = getStore();
  const w = await store.get("works", id);
  if (!w) return;
  await removeAllMedia("work", id);
  await store.remove("works", id);
  await logActivity(actor, "trabajo.borrar", "work", id, `Borró el trabajo ${w.title}`);
}

/**
 * Trabajos de referencia elegidos por el cliente ("Mi selección" o "Quiero algo parecido"):
 * solo se aceptan trabajos PUBLICADOS, sin repetir, máximo 10.
 */
export async function resolveReferenceWorks(slugs: string[]): Promise<{ slug: string; title: string }[]> {
  const clean = [...new Set(slugs.map((s) => s.trim().toLowerCase()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)))].slice(0, 10);
  if (!clean.length) return [];
  const rows = await getStore().list("works", { where: { slug: { in: clean }, status: "publicado" } });
  return clean.map((s) => rows.find((r) => r.slug === s)).filter(Boolean).map((r) => ({ slug: r!.slug, title: r!.title }));
}
