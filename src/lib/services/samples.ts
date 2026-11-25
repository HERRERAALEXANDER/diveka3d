import "server-only";
import { productInputSchema, workInputSchema } from "@/lib/domain/validation";
import { getStore } from "@/lib/store";
import { createProduct, deleteProduct, deleteCategory, saveCategory, setProductStatus } from "./catalog";
import { logActivity, UserError } from "./common";
import { createWork, deleteWork } from "./works";

/**
 * DATOS DE EJEMPLO para ver la web funcionando antes de cargar la información real.
 * Todos están marcados como EJEMPLO, no tienen fotos ni precios, y se borran con un clic.
 */
export const SAMPLE_PREFIX = "Ejemplo: ";

export async function loadSamples(actor: string) {
  const store = getStore();
  if ((await store.count("products", { is_sample: true })) > 0) throw new UserError("Los datos de ejemplo ya están cargados.");
  const catA = await saveCategory({ name: `${SAMPLE_PREFIX}Llaveros`, description: null, sort: 1, is_active: true }, actor);
  const catB = await saveCategory({ name: `${SAMPLE_PREFIX}Decoración`, description: null, sort: 2, is_active: true }, actor);
  const base = { availability: "bajo_pedido", status: "publicado" } as const;
  const p1 = await createProduct(
    productInputSchema.parse({
      ...base,
      name: "[EJEMPLO] Llavero personalizado",
      category_id: catA.id,
      short_description: "Producto de muestra. Reemplázalo por un producto real.",
      description: "Este es un texto de ejemplo para ver cómo se ve la ficha de producto. No describe un producto real de DIVEKA.",
      customization_options: "Texto de ejemplo 1\nTexto de ejemplo 2",
      is_featured: "on",
    }),
    actor,
    { is_sample: true },
  );
  await createProduct(
    productInputSchema.parse({ ...base, name: "[EJEMPLO] Pieza decorativa", category_id: catB.id, short_description: "Producto de muestra. Reemplázalo por uno real." }),
    actor,
    { is_sample: true },
  );
  await createProduct(
    productInputSchema.parse({ ...base, name: "[EJEMPLO] Producto oculto", status: "oculto", short_description: "Este NO debe verse en la web pública." }),
    actor,
    { is_sample: true },
  );
  await createWork(
    workInputSchema.parse({ title: "[EJEMPLO] Trabajo realizado", status: "publicado", description: "Trabajo de muestra para ver la galería. No es un trabajo real.", linked_product_id: p1.id, is_featured: "on", category_id: catA.id }),
    actor,
    { is_sample: true },
  );
  await createWork(workInputSchema.parse({ title: "[EJEMPLO] Otro trabajo", status: "publicado", category_id: catB.id }), actor, { is_sample: true });
  await logActivity(actor, "ejemplos.cargar", "system", null, "Cargó datos de ejemplo");
}

export async function removeSamples(actor: string) {
  const store = getStore();
  let hidden = 0;
  for (const w of await store.list("works", { where: { is_sample: true } })) await deleteWork(w.id, actor);
  for (const p of await store.list("products", { where: { is_sample: true } })) {
    try {
      await deleteProduct(p.id, actor);
    } catch (e) {
      if (!(e instanceof UserError)) throw e;
      await setProductStatus(p.id, "oculto", actor); // tiene cotizaciones de prueba: se oculta, no se borra
      hidden++;
    }
  }
  for (const c of await store.list("categories", {})) {
    if (c.name.startsWith(SAMPLE_PREFIX)) await deleteCategory(c.id, actor);
  }
  await logActivity(actor, "ejemplos.borrar", "system", null, "Borró los datos de ejemplo");
  return { hidden };
}
