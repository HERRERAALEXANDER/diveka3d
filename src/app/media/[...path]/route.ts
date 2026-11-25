import { env } from "@/lib/env";
import { getFiles } from "@/lib/files";

/**
 * Sirve las imágenes PÚBLICAS en modo local. (En Supabase se sirven desde su almacenamiento.)
 * Nunca entrega archivos del cajón privado.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (env.backend !== "local") return new Response("No encontrado", { status: 404 });
  const key = (await params).path.join("/");
  const file = await getFiles().get("public-media", key);
  if (!file) return new Response("No encontrado", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
