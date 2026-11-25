import "server-only";
import type { BusinessSettings } from "@/lib/domain/types";
import { getFiles } from "@/lib/files";
import { validateLogo } from "@/lib/images";
import { getStore } from "@/lib/store";
import { MissingColumnError } from "@/lib/store/types";
import { logActivity, newId, nowISO, UserError } from "./common";

/** Datos comerciales VERIFICADOS que entregó el propietario (sección 2 del plan). */
export const DEFAULT_SETTINGS: BusinessSettings = {
  id: 1,
  business_name: "DIVEKA Impresiones 3D",
  slogan: "Tus ideas, toman forma",
  whatsapp_number: "593993459564",
  instagram_url: "https://www.instagram.com/diveka3d/",
  tiktok_url: null, // pendiente: confirmar el enlace exacto de @diveka3d
  facebook_url: null,
  contact_email: null,
  city: null,
  about: null,
  response_note: null,
  logo_path: null,
  hero_video_path: null,
  shipping_note: "Realizamos envíos a Quito y a todo el Ecuador",
  shipping_confirmed: false,
  updated_at: "1970-01-01T00:00:00.000Z",
};

/** Columnas agregadas después de la primera versión (requieren migraciones SQL). */
const NEW_COLUMNS = ["hero_video_path", "shipping_note", "shipping_confirmed", "studio_links"];

export async function getSettings(): Promise<BusinessSettings> {
  const row = await getStore().get("business_settings", 1);
  // El nombre y el eslogan no se cambian desde el panel (decisión del propietario).
  return row ? { ...row, business_name: DEFAULT_SETTINGS.business_name, slogan: DEFAULT_SETTINGS.slogan } : DEFAULT_SETTINGS;
}

export async function updateSettings(patch: Partial<BusinessSettings>, actor: string) {
  const store = getStore();
  const current = await store.get("business_settings", 1);
  const { id: _id, business_name: _n, slogan: _s, ...safe } = patch;
  const next = { ...(current ?? DEFAULT_SETTINGS), ...safe, updated_at: nowISO() };
  let saved: BusinessSettings;
  try {
    saved = current ? await store.update("business_settings", 1, next) : await store.insert("business_settings", next);
  } catch (e) {
    // Si aún no se corrió el SQL de las columnas nuevas, se guarda lo demás igual (no se bloquea al administrador).
    if (!(e instanceof MissingColumnError)) throw e;
    const legacy = Object.fromEntries(Object.entries(next).filter(([k]) => !NEW_COLUMNS.includes(k))) as unknown as BusinessSettings;
    saved = current ? await store.update("business_settings", 1, legacy) : await store.insert("business_settings", legacy);
  }
  await logActivity(actor, "configuracion.actualizar", "business_settings", null, "Actualizó la configuración del negocio");
  return saved;
}

/** Guarda el logo ORIGINAL sin modificarlo. */
export async function setLogo(data: Buffer, actor: string) {
  const { ext, contentType } = await validateLogo(data);
  const settings = await getSettings();
  const key = `brand/logo-${newId().slice(0, 8)}.${ext}`;
  await getFiles().put("public-media", key, data, contentType);
  if (settings.logo_path) await getFiles().remove("public-media", [settings.logo_path]);
  await updateSettings({ logo_path: key }, actor);
  await logActivity(actor, "logo.subir", "business_settings", null, "Subió el logo oficial");
  return key;
}

/* ---------- Video de portada ---------- */
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;
const VIDEO_TYPES: Record<string, "mp4" | "webm"> = { "video/mp4": "mp4", "video/webm": "webm" };
const VIDEO_KEY = /^brand\/video-[a-f0-9]{8}\.(mp4|webm)$/;

/** Revisa tipo y peso del video y devuelve la ruta donde se guardará. */
export function newHeroVideoKey(type: string, size: number): string {
  const ext = VIDEO_TYPES[type];
  if (!ext) throw new UserError("El video debe ser MP4 o WebM. (Los videos del celular normalmente son MP4.)");
  if (!size || size > VIDEO_MAX_BYTES) throw new UserError("El video pesa más de 20 MB. Usa uno más corto (10 a 20 segundos).");
  return `brand/video-${newId().replace(/-/g, "").slice(0, 8)}.${ext}`;
}

/** Comprueba que el archivo es de verdad un video MP4 o WebM (mirando sus primeros bytes). */
export function looksLikeVideo(head: Uint8Array): boolean {
  const ftyp = head.length > 8 && String.fromCharCode(head[4], head[5], head[6], head[7]) === "ftyp";
  const ebml = head.length > 4 && head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3;
  return ftyp || ebml;
}

export function isHeroVideoKey(key: string): boolean {
  return VIDEO_KEY.test(key);
}

/** Registra el video ya subido como video de portada (y borra el anterior). */
export async function setHeroVideo(key: string, actor: string) {
  if (!VIDEO_KEY.test(key)) throw new UserError("Ruta de video no válida.");
  const settings = await getSettings();
  if (settings.hero_video_path && settings.hero_video_path !== key) await getFiles().remove("public-media", [settings.hero_video_path]);
  await updateSettings({ hero_video_path: key }, actor);
  await logActivity(actor, "video.subir", "business_settings", null, "Subió el video de portada");
}

export async function removeHeroVideo(actor: string) {
  const settings = await getSettings();
  if (settings.hero_video_path) await getFiles().remove("public-media", [settings.hero_video_path]);
  await updateSettings({ hero_video_path: null }, actor);
  await logActivity(actor, "video.quitar", "business_settings", null, "Quitó el video de portada");
}

/* ---------- DIVEKA Studio: enlaces externos ---------- */
export const STUDIO_TOOLS = [
  { key: "instagram", name: "DIVEKA | Instagram Studio", hint: "Publicaciones e imágenes para Instagram." },
  { key: "facebook", name: "DIVEKA | Facebook & Marketplace", hint: "Anuncios para Facebook y Marketplace." },
  { key: "tiktok", name: "DIVEKA | TikTok & Flow Studio", hint: "Portadas y contenido para TikTok." },
  { key: "stories", name: "DIVEKA | Stories Studio", hint: "Historias de Instagram y estados de WhatsApp." },
  { key: "campaign", name: "DIVEKA | Campaign Lab", hint: "Campañas y piezas especiales." },
] as const;
export type StudioToolKey = (typeof STUDIO_TOOLS)[number]["key"];

/** Solo se aceptan direcciones https completas (nada de javascript:, archivos ni direcciones internas). */
export function cleanStudioUrl(v: string): string | null {
  const t = v.trim();
  if (!t) return "";
  if (t.length > 500) return null;
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" || !u.hostname.includes(".") || u.username || u.password) return null;
    if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export async function saveStudioLinks(input: Record<string, string>, actor: string) {
  const links: Record<string, string> = {};
  for (const t of STUDIO_TOOLS) {
    const url = cleanStudioUrl(input[t.key] ?? "");
    if (url === null) throw new UserError(`La dirección de "${t.name}" no es válida. Debe empezar con https://`, t.key);
    if (url) links[t.key] = url;
  }
  const saved = await updateSettings({ studio_links: links }, actor);
  if (saved.studio_links === undefined) throw new UserError("Falta correr el SQL pendiente en Supabase para guardar los enlaces.");
  return links;
}
