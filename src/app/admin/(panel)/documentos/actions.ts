"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import { documentInputSchema, fieldErrors, formToObject } from "@/lib/domain/validation";
import { UserError } from "@/lib/services/common";
import { discardDocument, documentAdminPath, saveDocument, startDocument } from "@/lib/services/documents";

const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Cualquier fallo se muestra en el formulario: así no se pierde lo escrito. */
async function attempt<T>(fn: () => Promise<T>): Promise<{ value: T } | { error: ActionState }> {
  try {
    return { value: await fn() };
  } catch (e) {
    if (e instanceof UserError) return { error: { message: e.message, fields: e.field ? { [e.field]: e.message } : undefined } };
    console.error("[documentos]", e);
    return { error: { message: "No se pudo completar. Revisa tu conexión e inténtalo de nuevo: lo que escribiste sigue aquí." } };
  }
}

export async function openDocument(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const type = fd.get("entity_type");
  const id = fd.get("entity_id");
  if (!isId(id) || (type !== "quote" && type !== "order")) return { message: "Solicitud no válida." };
  const r = await attempt(() => startDocument({ entity_type: type, entity_id: id }, admin.email));
  if ("error" in r) return r.error;
  redirect(`/admin/documentos/${r.value.id}`);
}

export async function saveDocumentForm(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  const parsed = documentInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "No se guardó: revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  const issue = fd.get("accion") === "emitir";
  const r = await attempt(() => saveDocument(id, parsed.data, admin.email, issue));
  if ("error" in r) return r.error;
  const back = documentAdminPath(r.value);
  revalidatePath(back);
  if (issue) redirect(`${back}#documentos`);
  revalidatePath(`/admin/documentos/${id}`);
  return { ok: true, message: "Borrador guardado." };
}

export async function discardDocumentForm(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (!isId(id)) return { message: "Solicitud no válida." };
  const r = await attempt(() => discardDocument(id, admin.email));
  if ("error" in r) return r.error;
  const back = documentAdminPath(r.value);
  revalidatePath(back);
  redirect(back);
}
