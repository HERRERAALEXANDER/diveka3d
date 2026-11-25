import { clientIp, rateLimit } from "@/lib/rate-limit";
import { track } from "@/lib/services/metrics";

/** Recibe el conteo anónimo de visitas y clics. */
export async function POST(req: Request) {
  try {
    if (!rateLimit(`track:${await clientIp()}`, 120, 60_000)) return new Response(null, { status: 204 });
    const text = await req.text();
    if (text.length > 500) return new Response(null, { status: 204 });
    const { path, kind } = JSON.parse(text) as { path?: unknown; kind?: unknown };
    if (typeof path === "string" && typeof kind === "string") await track(path, kind as never);
  } catch {
    /* un conteo fallido no es un error para el visitante */
  }
  return new Response(null, { status: 204 });
}
