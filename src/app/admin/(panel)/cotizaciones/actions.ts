"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors, formToObject, quoteUpdateSchema } from "@/lib/domain/validation";
import { UserError } from "@/lib/services/common";
import { convertQuoteToOrder, deleteQuote, updateQuote } from "@/lib/services/quotes";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function saveQuote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  const parsed = quoteUpdateSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  try {
    await updateQuote(id, parsed.data, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  revalidatePath(`/admin/cotizaciones/${id}`);
  return { ok: true, message: "Cotización actualizada." };
}

export async function createOrderFromQuote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  let orderId: string;
  try {
    orderId = (await convertQuoteToOrder(id, admin.email)).order.id;
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  redirect(`/admin/pedidos/${orderId}`);
}

export async function removeQuote(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  try {
    await deleteQuote(id, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[eliminar]", e);
    return { message: "No se pudo eliminar todo. Inténtalo de nuevo." };
  }
  redirect("/admin/cotizaciones");
}
