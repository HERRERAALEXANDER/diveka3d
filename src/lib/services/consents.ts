import "server-only";
import crypto from "node:crypto";
import type { Consent } from "@/lib/domain/types";
import { type Documento, textoCasilla, VERSION } from "@/lib/legal";
import { getStore } from "@/lib/store";
import { MissingColumnError } from "@/lib/store/types";
import { logActivity, newId, nowISO } from "./common";

/** Cómo llegó la aceptación: página, navegador y huella de la conexión (nunca la dirección IP en claro). */
export interface ConsentEvidence {
  origin: string;
  ip_hash: string | null;
  user_agent: string | null;
}

const DOCUMENTOS: Documento[] = ["terminos", "privacidad"];

export function hashIp(ip: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(ip).digest("hex").slice(0, 32);
}

/** Guarda una fila por documento aceptado. El registro solo crece: no se edita ni se borra desde la web. */
export async function recordConsents(quote: { id: string; code: string }, evidence: ConsentEvidence, at = nowISO()) {
  try {
    for (const document of DOCUMENTOS) {
      await getStore().insert("consents", {
        id: newId(),
        quote_id: quote.id,
        quote_code: quote.code,
        document,
        version: VERSION[document],
        statement: textoCasilla(document),
        method: "casilla marcada por la persona (sin marcar por defecto)",
        ...evidence,
        accepted_at: at,
      });
    }
  } catch (e) {
    // Sin la migración 000007 (o si falla la tabla), la prueba queda en la actividad: nunca se pierde.
    if (!(e instanceof MissingColumnError)) console.error("[consentimiento]", e);
    await logActivity("cliente", "consentimiento.aceptado", "quote", quote.id, `${quote.code}: aceptó por separado Términos (v${VERSION.terminos}) y Privacidad (v${VERSION.privacidad}) en ${evidence.origin} el ${at}. Huella de conexión: ${evidence.ip_hash ?? "no disponible"}`);
  }
}

/** Registro de una cotización. null = la tabla todavía no existe. */
export async function listConsents(quoteId: string): Promise<Consent[] | null> {
  try {
    return await getStore().list("consents", { where: { quote_id: quoteId }, orderBy: [{ column: "document" }] });
  } catch (e) {
    if (e instanceof MissingColumnError) return null;
    throw e;
  }
}
