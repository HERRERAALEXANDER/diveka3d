"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors, formToObject, orderInputSchema, orderStatusSchema } from "@/lib/domain/validation";
import { UserError } from "@/lib/services/common";
import { createOrderRecord, deleteOrder, setOrderStatus, updateOrder } from "@/lib/services/orders";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Pedido creado a mano (por ejemplo, un cliente que escribió por WhatsApp o Marketplace). */
export async function saveOrder(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = orderInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  const id = fd.get("id");
  if (isId(id)) {
    await updateOrder(id, parsed.data, admin.email);
    revalidatePath(`/admin/pedidos/${id}`);
    return { ok: true, message: "Pedido actualizado." };
  }
  const order = await createOrderRecord({ ...parsed.data, quote_id: null, contact_id: null }, admin.email);
  redirect(`/admin/pedidos/${order.id}`);
}

export async function changeOrderStatus(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  const parsed = orderStatusSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Estado no válido." };
  try {
    await setOrderStatus(id, parsed.data.status, parsed.data.note, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  revalidatePath(`/admin/pedidos/${id}`);
  return { ok: true, message: "Estado actualizado." };
}

export async function removeOrder(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  try {
    await deleteOrder(id, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[eliminar]", e);
    return { message: "No se pudo eliminar todo. Inténtalo de nuevo." };
  }
  redirect("/admin/pedidos");
}
