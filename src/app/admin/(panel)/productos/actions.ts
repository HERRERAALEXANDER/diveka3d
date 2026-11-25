"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { PRODUCT_STATUSES, type ProductStatus } from "@/lib/domain/types";
import { fieldErrors, formToObject, productInputSchema } from "@/lib/domain/validation";
import { createProduct, deleteProduct, setProductStatus, updateProduct } from "@/lib/services/catalog";
import { UserError } from "@/lib/services/common";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function saveProduct(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = productInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  const id = fd.get("id");
  let newId: string | null = null;
  try {
    if (isId(id)) await updateProduct(id, parsed.data, admin.email);
    else newId = (await createProduct(parsed.data, admin.email)).id;
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[producto]", e);
    return { message: "No se pudo guardar el producto." };
  }
  revalidatePath("/admin/productos");
  if (newId) redirect(`/admin/productos/${newId}?creado=1`);
  return { ok: true, message: "Cambios guardados." };
}

export async function changeProductStatus(fd: FormData) {
  const admin = await requireAdmin();
  const id = fd.get("id");
  const status = fd.get("status") as ProductStatus;
  if (!isId(id) || !PRODUCT_STATUSES.includes(status)) return;
  await setProductStatus(id, status, admin.email);
  revalidatePath("/admin/productos");
  revalidatePath(`/admin/productos/${id}`);
}

export async function removeProduct(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  try {
    await deleteProduct(id, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  redirect("/admin/productos?borrado=1");
}
