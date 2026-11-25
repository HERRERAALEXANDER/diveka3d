import "server-only";
import { cotizacionPdf } from "@/lib/cotizacion-pdf";
import { env } from "@/lib/env";
import { pngDataUrl } from "@/lib/og";
import { getDocument } from "./documents";
import { getSettings } from "./settings";

const NO_EXISTE = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store" } });

/** Entrega el PDF. Quien llama ya verificó el permiso: sesión de administrador o enlace firmado. */
export async function documentPdfResponse(id: string, opts: { borradores: boolean }): Promise<Response> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NO_EXISTE();
  const doc = await getDocument(id);
  if (!doc || (!opts.borradores && !doc.issued_at)) return NO_EXISTE();
  const settings = await getSettings();
  const url = await pngDataUrl(settings.logo_path, { max: 600, trim: true });
  const logo = url ? Buffer.from(url.split(",")[1], "base64") : null;
  const pdf = await cotizacionPdf(doc, { settings, logo, siteUrl: env.siteUrl, estado: doc.estado });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${doc.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
