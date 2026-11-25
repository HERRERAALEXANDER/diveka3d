"use server";
import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/session";
import type { MediaOwner } from "@/lib/domain/types";
import { UserError } from "@/lib/services/common";
import { addImages, makeCover, removeMedia } from "@/lib/services/media";
import { getStore } from "@/lib/store";

const OWNERS: MediaOwner[] = ["product", "work"];

function back(owner: string, id: string) {
  revalidatePath(owner === "work" ? `/admin/trabajos/${id}` : `/admin/productos/${id}`);
}

export async function uploadImages(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const owner = String(fd.get("owner_type")) as MediaOwner;
  const ownerId = String(fd.get("owner_id"));
  if (!OWNERS.includes(owner) || !/^[0-9a-f-]{36}$/i.test(ownerId)) return { message: "Solicitud no válida." };
  const exists = await getStore().get(owner === "work" ? "works" : "products", ownerId);
  if (!exists) return { message: "No existe el registro." };
  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { message: "Elige al menos una foto." };
  try {
    const alt = String(fd.get("alt") ?? "").trim().slice(0, 160) || null;
    const { added, errors } = await addImages(owner, ownerId, files, admin.email, alt);
    back(owner, ownerId);
    if (errors.length) return { ok: added > 0, message: `${added} foto(s) subidas. Con problemas: ${errors.join(" · ")}` };
    return { ok: true, message: `${added} foto(s) subidas y optimizadas.` };
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[fotos]", e);
    return { message: "No se pudieron subir las fotos." };
  }
}

async function mediaFromForm(fd: FormData) {
  const id = String(fd.get("media_id"));
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return getStore().get("media", id);
}

export async function deleteImage(fd: FormData) {
  const admin = await requireAdmin();
  const m = await mediaFromForm(fd);
  if (!m) return;
  await removeMedia(m.id, admin.email);
  back(m.owner_type, m.owner_id ?? "");
}

export async function setCoverImage(fd: FormData) {
  await requireAdmin();
  const m = await mediaFromForm(fd);
  if (!m) return;
  await makeCover(m.id);
  back(m.owner_type, m.owner_id ?? "");
}
