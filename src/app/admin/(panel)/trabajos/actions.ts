"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors, formToObject, workInputSchema } from "@/lib/domain/validation";
import { UserError } from "@/lib/services/common";
import { createWork, deleteWork, updateWork } from "@/lib/services/works";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export async function saveWork(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = workInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  const id = fd.get("id");
  let newId: string | null = null;
  try {
    if (isId(id)) await updateWork(id, parsed.data, admin.email);
    else newId = (await createWork(parsed.data, admin.email)).id;
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[trabajo]", e);
    return { message: "No se pudo guardar el trabajo." };
  }
  revalidatePath("/admin/trabajos");
  if (newId) redirect(`/admin/trabajos/${newId}?creado=1`);
  return { ok: true, message: "Cambios guardados." };
}

export async function removeWork(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  await deleteWork(id, admin.email);
  redirect("/admin/trabajos?borrado=1");
}
