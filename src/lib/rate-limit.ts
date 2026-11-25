import "server-only";
import { headers } from "next/headers";

/**
 * Límite de intentos por dirección IP, en memoria. Frena abusos básicos (envíos masivos de
 * formularios, intentos de adivinar la contraseña). En servidores con varias instancias el límite
 * es por instancia: es una protección razonable, no absoluta.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  // Netlify solo garantiza esta cabecera; las otras las puede inventar el visitante y quedan para uso local.
  return (h.get("x-nf-client-connection-ip") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "local").trim().slice(0, 64);
}
