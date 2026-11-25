import { getAdmin } from "@/lib/auth/session";
import { documentPdfResponse } from "@/lib/services/document-pdf";

/** PDF de cualquier versión, también borradores: solo para un administrador con sesión. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) return new Response("No autorizado", { status: 401 });
  return documentPdfResponse((await params).id, { borradores: true });
}
