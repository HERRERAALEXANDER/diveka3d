import "server-only";
import type { Media, MediaOwner } from "@/lib/domain/types";
import { getFiles, publicUrl } from "@/lib/files";
import { ImageError, processImage } from "@/lib/images";
import { getStore } from "@/lib/store";
import { logActivity, newId, nowISO, UserError } from "./common";

export const MAX_ADMIN_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_IMAGES_PER_UPLOAD = 10;

export interface MediaView extends Media {
  url_lg: string;
  url_sm: string;
}

export function toView(m: Media): MediaView {
  return { ...m, url_lg: publicUrl(m.path_lg)!, url_sm: publicUrl(m.path_sm)! };
}

export async function listMedia(owner_type: MediaOwner, owner_id: string): Promise<MediaView[]> {
  const rows = await getStore().list("media", {
    where: { owner_type, owner_id },
    orderBy: [{ column: "sort" }, { column: "created_at" }],
  });
  return rows.map(toView);
}

/** Primera foto de cada dueño (para tarjetas de listas). */
export async function coverMap(owner_type: MediaOwner, ids: string[]): Promise<Record<string, MediaView>> {
  if (!ids.length) return {};
  const rows = await getStore().list("media", {
    where: { owner_type, owner_id: { in: ids } },
    orderBy: [{ column: "sort" }, { column: "created_at" }],
  });
  const out: Record<string, MediaView> = {};
  for (const r of rows) if (r.owner_id && !out[r.owner_id]) out[r.owner_id] = toView(r);
  return out;
}

export async function addImages(
  owner_type: MediaOwner,
  owner_id: string,
  files: File[],
  actor: string,
  alt: string | null,
): Promise<{ added: number; errors: string[] }> {
  const valid = files.filter((f) => f && f.size > 0);
  if (valid.length > MAX_IMAGES_PER_UPLOAD) throw new UserError(`Sube como máximo ${MAX_IMAGES_PER_UPLOAD} fotos a la vez.`);
  const store = getStore();
  const existing = await store.count("media", { owner_type, owner_id });
  const errors: string[] = [];
  let added = 0;
  for (const file of valid) {
    try {
      const img = await processImage(Buffer.from(await file.arrayBuffer()), { maxBytes: MAX_ADMIN_IMAGE_BYTES });
      const id = newId();
      const base = `${owner_type}/${owner_id}/${id}`;
      await getFiles().put("public-media", `${base}-lg.webp`, img.lg, "image/webp");
      await getFiles().put("public-media", `${base}-sm.webp`, img.sm, "image/webp");
      await store.insert("media", {
        id,
        owner_type,
        owner_id,
        path_lg: `${base}-lg.webp`,
        path_sm: `${base}-sm.webp`,
        width: img.width,
        height: img.height,
        alt,
        sort: existing + added,
        use_in_marketing: true,
        created_at: nowISO(),
      });
      added++;
    } catch (e) {
      errors.push(`${file.name}: ${e instanceof ImageError ? e.message : "no se pudo procesar."}`);
      if (!(e instanceof ImageError)) console.error("[media]", e);
    }
  }
  if (added) await logActivity(actor, "fotos.subir", owner_type, owner_id, `Subió ${added} foto(s)`);
  return { added, errors };
}

export async function removeMedia(id: string, actor: string) {
  const store = getStore();
  const m = await store.get("media", id);
  if (!m) return;
  await getFiles().remove("public-media", [m.path_lg, m.path_sm]);
  await store.remove("media", id);
  await logActivity(actor, "fotos.borrar", m.owner_type, m.owner_id, "Quitó una foto");
}

/** Pone una foto como principal (primera). */
export async function makeCover(id: string) {
  const store = getStore();
  const m = await store.get("media", id);
  if (!m?.owner_id) return;
  const all = await store.list("media", { where: { owner_type: m.owner_type, owner_id: m.owner_id }, orderBy: [{ column: "sort" }] });
  const ordered = [m, ...all.filter((x) => x.id !== id)];
  for (let i = 0; i < ordered.length; i++) if (ordered[i].sort !== i) await store.update("media", ordered[i].id, { sort: i });
}

export async function removeAllMedia(owner_type: MediaOwner, owner_id: string) {
  const store = getStore();
  const rows = await store.list("media", { where: { owner_type, owner_id } });
  await getFiles().remove("public-media", rows.flatMap((r) => [r.path_lg, r.path_sm]));
  for (const r of rows) await store.remove("media", r.id);
}
