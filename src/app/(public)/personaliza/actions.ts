"use server";
import { fieldErrors, formToObject, quoteInputSchema } from "@/lib/domain/validation";
import { checkFormToken } from "@/lib/form-token";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { UserError } from "@/lib/services/common";
import { env } from "@/lib/env";
import { quoteNoticeHtml, sendTelegram } from "@/lib/notify/telegram";
import { headers } from "next/headers";
import { hashIp } from "@/lib/services/consents";
import { createQuote } from "@/lib/services/quotes";
import { resolveReferenceWorks } from "@/lib/services/works";

export type QuoteFormState =
  | { status: "idle" }
  | { status: "error"; message: string; fields: Record<string, string>; values: Record<string, string> }
  | { status: "ok"; code: string; name: string; summary: QuoteSummary };

/** Resumen que el cliente envía por WhatsApp a DIVEKA al terminar (solo lo que él mismo escribió). */
export interface QuoteSummary {
  name: string;
  phone: string;
  channel: string;
  product_type: string;
  description: string;
  quantity: string;
  desired_date: string;
  photos: number;
}

/** Recibe el formulario público de cotización. */
export async function submitQuote(_prev: QuoteFormState, fd: FormData): Promise<QuoteFormState> {
  const values = formToObject(fd);
  delete values.form_token;
  delete values.website;
  delete values.ref_works;
  delete values.origin;
  const fail = (message: string, fields: Record<string, string> = {}): QuoteFormState => ({ status: "error", message, fields, values });

  // Protección contra bots: campo trampa invisible + tiempo mínimo + límite por conexión.
  if (fd.get("website")) return fail("No se pudo enviar la solicitud.");
  const token = checkFormToken(fd.get("form_token") as string);
  if (token === "fast") return fail("Espera unos segundos y vuelve a enviar el formulario.");
  if (token !== "ok") return fail("El formulario caducó. Recarga la página e inténtalo de nuevo.");
  if (!rateLimit(`quote:${await clientIp()}`, 5, 10 * 60_000)) {
    return fail("Recibimos varias solicitudes seguidas desde tu conexión. Espera unos minutos o escríbenos por WhatsApp.");
  }

  // Trabajos de referencia (Mi selección): se verifican y se agregan al inicio de la descripción, sin duplicados.
  const refs = await resolveReferenceWorks(String(fd.get("ref_works") ?? "").split(","));
  const refLine = refs.length ? `Trabajos de referencia: ${refs.map((r) => r.title).join(", ")}.` : "";
  const desc = String(values.description ?? "");
  if (refLine && !desc.includes(refLine)) values.description = `${refLine}

${desc}`.slice(0, 2000).toWellFormed();
  const parsed = quoteInputSchema.safeParse(values);
  if (refLine) values.description = desc; // si hay errores, el cliente ve su texto tal como lo escribió
  if (!parsed.success) return fail("Revisa los campos marcados en rojo.", fieldErrors(parsed.error));

  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  try {
    const origin = String(fd.get("origin") ?? "");
    const quote = await createQuote(parsed.data, files, {
      origin: `formulario en ${["/personaliza", "/contacto"].includes(origin) ? origin : "la web"}`,
      ip_hash: hashIp(await clientIp(), env.sessionSecret),
      user_agent: (await headers()).get("user-agent")?.slice(0, 300) ?? null,
    });
    const d = parsed.data;
    // Aviso automático al dueño por Telegram (si está configurado). Si falla, la solicitud igual queda guardada.
    await sendTelegram(
      quoteNoticeHtml({
        id: quote.id,
        code: quote.code,
        name: d.name,
        phone: String(d.phone ?? ""),
        channel: String(d.preferred_channel ?? ""),
        email: (d as { email?: string | null }).email ?? null,
        instagram: (d as { instagram?: string | null }).instagram ?? null,
        product_type: String(d.product_type ?? ""),
        description: String(d.description ?? ""),
        quantity: d.quantity ?? null,
        desired_date: d.desired_date ?? null,
        photos: files.length,
        panelUrl: `${env.siteUrl}/admin/cotizaciones/${quote.id}`,
      }),
    );
    return {
      status: "ok",
      code: quote.code,
      name: d.name.split(" ")[0],
      summary: {
        name: d.name,
        phone: String(d.phone ?? ""),
        channel: String(d.preferred_channel ?? ""),
        product_type: String(d.product_type ?? ""),
        description: String(d.description ?? "").slice(0, 600),
        quantity: d.quantity ? String(d.quantity) : "",
        desired_date: d.desired_date ? String(d.desired_date) : "",
        photos: files.length,
      },
    };
  } catch (e) {
    if (e instanceof UserError) return fail(e.message, e.field ? { [e.field]: e.message } : {});
    console.error("[cotizacion]", e);
    return fail("No pudimos guardar tu solicitud por un problema técnico. Inténtalo de nuevo o escríbenos por WhatsApp.");
  }
}
