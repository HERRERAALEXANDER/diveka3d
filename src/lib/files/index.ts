import "server-only";
import fs from "node:fs";
import path from "node:path";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Dos "cajones" de archivos separados:
 *  - public-media: fotos de catálogo, trabajos y logo (cualquiera puede verlas).
 *  - private-uploads: fotos que envían los clientes (solo el administrador).
 */
export type Bucket = "public-media" | "private-uploads";

export interface FileStore {
  put(bucket: Bucket, key: string, data: Buffer, contentType: string): Promise<void>;
  get(bucket: Bucket, key: string): Promise<{ data: Buffer; contentType: string } | null>;
  remove(bucket: Bucket, keys: string[]): Promise<void>;
}

/** Valida una ruta interna: solo letras, números, guiones, puntos y "/" sin "..". */
export function safeKey(key: string): string {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9/_.-]*$/.test(key) || key.includes("..") || key.includes("//")) {
    throw new Error("Ruta de archivo no válida");
  }
  return key;
}

const TYPES: Record<string, string> = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".mp4": "video/mp4", ".webm": "video/webm" };

/** ADAPTADOR DE DESARROLLO LOCAL: guarda archivos en .data/storage. */
class LocalFiles implements FileStore {
  constructor(private root: string) {}
  private full(bucket: Bucket, key: string) {
    const base = path.join(this.root, bucket);
    const p = path.resolve(base, safeKey(key));
    if (!p.startsWith(path.resolve(base) + path.sep)) throw new Error("Ruta de archivo no válida");
    return p;
  }
  async put(bucket: Bucket, key: string, data: Buffer) {
    const p = this.full(bucket, key);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, data);
  }
  async get(bucket: Bucket, key: string) {
    let p: string;
    try {
      p = this.full(bucket, key);
    } catch {
      return null;
    }
    if (!fs.existsSync(p)) return null;
    return { data: fs.readFileSync(p), contentType: TYPES[path.extname(p).toLowerCase()] ?? "application/octet-stream" };
  }
  async remove(bucket: Bucket, keys: string[]) {
    for (const k of keys) {
      try {
        fs.rmSync(this.full(bucket, k), { force: true });
      } catch {
        /* ignorar */
      }
    }
  }
}

class SupabaseFiles implements FileStore {
  async put(bucket: Bucket, key: string, data: Buffer, contentType: string) {
    const { error } = await supabaseAdmin().storage.from(bucket).upload(safeKey(key), data, {
      contentType,
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) {
      console.error("[storage] upload", error.message);
      throw new Error("No se pudo guardar el archivo");
    }
  }
  async get(bucket: Bucket, key: string) {
    const { data, error } = await supabaseAdmin().storage.from(bucket).download(safeKey(key));
    if (error || !data) return null;
    return { data: Buffer.from(await data.arrayBuffer()), contentType: data.type || "application/octet-stream" };
  }
  async remove(bucket: Bucket, keys: string[]) {
    if (!keys.length) return;
    const { error } = await supabaseAdmin().storage.from(bucket).remove(keys.map(safeKey));
    if (error) {
      console.error("[storage] remove", error.message);
      throw new Error("No se pudo borrar el archivo");
    }
  }
}

let cached: { key: string; fs: FileStore } | null = null;
export function getFiles(): FileStore {
  const key = env.backend === "supabase" ? "supabase" : `local:${env.localDataDir}`;
  if (cached?.key !== key) {
    cached = { key, fs: env.backend === "supabase" ? new SupabaseFiles() : new LocalFiles(path.join(env.localDataDir, "storage")) };
  }
  return cached.fs;
}

/** Dirección pública de una imagen del cajón público. */
export function publicUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (env.backend === "supabase") return `${env.supabaseUrl}/storage/v1/object/public/public-media/${key}`;
  return `/media/${key}`;
}

/**
 * Enlace temporal para que el navegador del ADMINISTRADOR suba un archivo grande (video)
 * directo al almacenamiento, sin pasar por el servidor (que en Vercel solo acepta 4,5 MB).
 * Solo existe en modo Supabase; en modo local devuelve null y se sube por el servidor.
 */
export async function signedUploadUrl(key: string): Promise<string | null> {
  if (env.backend !== "supabase") return null;
  const { data, error } = await supabaseAdmin().storage.from("public-media").createSignedUploadUrl(safeKey(key));
  if (error || !data) {
    console.error("[storage] signed upload", error?.message);
    throw new Error("No se pudo preparar la subida del video");
  }
  return data.signedUrl;
}
