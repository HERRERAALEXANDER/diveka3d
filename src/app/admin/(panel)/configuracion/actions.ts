"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionState } from "@/components/admin/ui";
import { logoutAdmin, requireAdmin } from "@/lib/auth/session";
import { categoryInputSchema, fieldErrors, formToObject, settingsInputSchema } from "@/lib/domain/validation";
import { ImageError } from "@/lib/images";
import { deleteCategory, saveCategory } from "@/lib/services/catalog";
import { logActivity, UserError } from "@/lib/services/common";
import { loadSamples, removeSamples } from "@/lib/services/samples";
import { getFiles, signedUploadUrl } from "@/lib/files";
import { isHeroVideoKey, looksLikeVideo, newHeroVideoKey, removeHeroVideo, setHeroVideo, setLogo, updateSettings } from "@/lib/services/settings";

export async function saveSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = settingsInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos marcados.", fields: fieldErrors(parsed.error) };
  const saved = await updateSettings(parsed.data, admin.email);
  revalidatePath("/", "layout");
  if (saved.shipping_note === undefined) {
    return { ok: true, message: "Configuración guardada. El texto de envíos y los enlaces de Studio aún no se pueden guardar: falta correr el SQL pendiente en Supabase." };
  }
  return { ok: true, message: "Configuración guardada." };
}

export async function uploadLogo(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const file = fd.get("logo");
  if (!(file instanceof File) || !file.size) {
    console.warn("[logo] rechazado: no se eligió archivo");
    return { message: "Elige el archivo del logo." };
  }
  console.info(`[logo] recibido: tipo=${file.type || "desconocido"} extension=${file.name.split(".").pop()} peso=${Math.round(file.size / 1024)}KB`);
  try {
    await setLogo(Buffer.from(await file.arrayBuffer()), admin.email);
  } catch (e) {
    if (e instanceof ImageError) {
      console.warn("[logo] rechazado:", e.message);
      return { message: e.message };
    }
    console.error("[logo]", e);
    return { message: "No se pudo subir el logo." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Logo subido. Se usa tal cual, sin modificarlo." };
}

export async function saveCategoryAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = categoryInputSchema.safeParse(formToObject(fd));
  if (!parsed.success) return { message: "Revisa los campos.", fields: fieldErrors(parsed.error) };
  const id = fd.get("id");
  try {
    await saveCategory(parsed.data, admin.email, typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id) ? id : undefined);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
  revalidatePath("/admin/configuracion");
  return { ok: true, message: "Categoría guardada." };
}

export async function deleteCategoryAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = fd.get("id");
  if (typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id)) await deleteCategory(id, admin.email);
  revalidatePath("/admin/configuracion");
}

export async function samplesAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  try {
    if (fd.get("op") === "load") {
      await loadSamples(admin.email);
      revalidatePath("/", "layout");
      return { ok: true, message: "Datos de ejemplo cargados. Mira la web pública." };
    }
    const { hidden } = await removeSamples(admin.email);
    revalidatePath("/", "layout");
    return { ok: true, message: hidden ? `Ejemplos borrados (${hidden} ocultado(s) porque tienen cotizaciones de prueba).` : "Datos de ejemplo borrados." };
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    throw e;
  }
}

export async function logout() {
  const admin = await requireAdmin();
  await logActivity(admin.email, "sesion.salir", "auth", null, "Cerró sesión");
  await logoutAdmin();
  redirect("/admin/ingresar");
}

/* ---------- Video de portada ---------- */

/** Paso 1: revisa el video. En modo Supabase entrega un enlace temporal para subirlo directo. */
export async function prepareHeroVideo(type: string, size: number): Promise<{ key?: string; url?: string | null; message?: string }> {
  await requireAdmin();
  try {
    const key = newHeroVideoKey(String(type), Number(size));
    return { key, url: await signedUploadUrl(key) };
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[video]", e);
    return { message: "No se pudo preparar la subida del video. Revisa tu conexión." };
  }
}

/** Paso 2 (modo Supabase): el video ya se subió; se revisa y se activa en la portada. */
export async function confirmHeroVideo(key: string): Promise<ActionState> {
  const admin = await requireAdmin();
  const k = String(key);
  if (!isHeroVideoKey(k)) return { message: "Ruta de video no válida." };
  try {
    const file = await getFiles().get("public-media", k);
    if (!file || !looksLikeVideo(new Uint8Array(file.data.subarray(0, 16)))) {
      if (file) await getFiles().remove("public-media", [k]);
      return { message: "El archivo no parece un video MP4 o WebM válido." };
    }
    await setHeroVideo(k, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[video]", e);
    return { message: "No se pudo guardar el video." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Video de portada guardado. Ya se ve en la página de inicio." };
}

/** Modo local: el video se envía por el servidor. */
export async function uploadHeroVideoLocal(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const file = fd.get("video");
  if (!(file instanceof File) || !file.size) return { message: "Elige el video." };
  try {
    const key = newHeroVideoKey(file.type, file.size);
    const data = Buffer.from(await file.arrayBuffer());
    if (!looksLikeVideo(new Uint8Array(data.subarray(0, 16)))) return { message: "El archivo no parece un video MP4 o WebM válido." };
    await getFiles().put("public-media", key, data, file.type);
    await setHeroVideo(key, admin.email);
  } catch (e) {
    if (e instanceof UserError) return { message: e.message };
    console.error("[video]", e);
    return { message: "No se pudo guardar el video." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Video de portada guardado." };
}

export async function removeHeroVideoAction(): Promise<ActionState> {
  const admin = await requireAdmin();
  await removeHeroVideo(admin.email);
  revalidatePath("/", "layout");
  return { ok: true, message: "Video quitado. La portada vuelve a mostrar la foto." };
}
