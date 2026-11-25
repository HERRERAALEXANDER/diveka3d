import { beforeEach, describe, expect, it, vi } from "vitest";
import { quoteInputSchema } from "@/lib/domain/validation";
import { textoCasilla, VERSION } from "@/lib/legal";
import { hashIp, listConsents } from "@/lib/services/consents";
import { createQuote } from "@/lib/services/quotes";
import { getStore } from "@/lib/store";
import { MissingColumnError } from "@/lib/store/types";
import { freshStore, validQuoteForm } from "./helpers/fixtures";

const prueba = { origin: "formulario en /contacto", ip_hash: hashIp("190.1.2.3", "x".repeat(32)), user_agent: "Navegador de prueba" };
beforeEach(() => {
  freshStore();
});

describe("Registro de aceptación", () => {
  it("guarda una fila por documento con cuándo, qué versión, qué texto y cómo", async () => {
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), [], prueba);
    const filas = (await listConsents(q.id))!;
    expect(filas.map((c) => c.document)).toEqual(["privacidad", "terminos"]);
    for (const c of filas) {
      expect(c).toMatchObject({ quote_code: q.code, version: VERSION[c.document], statement: textoCasilla(c.document), accepted_at: q.consent_at, ...prueba });
      expect(c.method).toMatch(/casilla/);
    }
  });

  it("nunca guarda la dirección IP en claro", async () => {
    expect(prueba.ip_hash).toMatch(/^[0-9a-f]{32}$/);
    expect(prueba.ip_hash).not.toContain("190");
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), [], prueba);
    expect(JSON.stringify(await listConsents(q.id))).not.toContain("190.1.2.3");
  });

  it("si la tabla aún no existe, la constancia queda en la actividad y la cotización se guarda", async () => {
    const store = getStore();
    const insert = store.insert.bind(store);
    vi.spyOn(store, "insert").mockImplementation(async (t, row) => {
      if (t === "consents") throw new MissingColumnError("consents");
      return insert(t, row as never);
    });
    const q = await createQuote(quoteInputSchema.parse(validQuoteForm), [], prueba);
    const [log] = await store.list("activity_log", { where: { action: "consentimiento.aceptado" } });
    expect(log.entity_id).toBe(q.id);
    expect(log.summary).toContain(VERSION.privacidad);
    expect(log.summary).toContain(prueba.ip_hash);
  });
});
