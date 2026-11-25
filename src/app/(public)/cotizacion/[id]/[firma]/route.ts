import { rateLimit } from "@/lib/rate-limit";
import { documentPdfResponse } from "@/lib/services/document-pdf";
import { verifyDocument } from "@/lib/tracking";

/** Enlace privado del cliente a su PDF. Si la firma no coincide, no se revela si la cotización existe. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; firma: string }> }) {
  const { id, firma } = await params;
  if (!verifyDocument(id, firma)) return new Response("No encontrado", { status: 404 });
  if (!rateLimit(`pdf:${id}`, 30, 60_000)) return new Response("Demasiadas descargas. Espera un minuto.", { status: 429 });
  return documentPdfResponse(id, { borradores: false });
}
