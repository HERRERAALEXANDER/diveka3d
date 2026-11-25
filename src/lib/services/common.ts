import "server-only";
import crypto from "node:crypto";
import { getStore } from "@/lib/store";

export const nowISO = () => new Date().toISOString();
export const newId = () => crypto.randomUUID();

/** Error con mensaje pensado para mostrarse al usuario tal cual. */
export class UserError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = "UserError";
  }
}

/** Borra todo lo que guarda datos de la persona alrededor de una cotización o pedido: PDF, historial y actividad. */
export async function removeTraces(entity_type: "quote" | "order", entity_id: string) {
  const store = getStore();
  for (const table of ["quote_documents", "status_history", "activity_log"] as const) {
    for (const row of await store.list(table, { where: { entity_type, entity_id } })) await store.remove(table, row.id);
  }
}

export async function logActivity(
  actor: string,
  action: string,
  entity_type: string,
  entity_id: string | null,
  summary: string,
) {
  try {
    await getStore().insert("activity_log", {
      id: newId(),
      actor,
      action,
      entity_type,
      entity_id,
      summary: summary.slice(0, 300),
      created_at: nowISO(),
    });
  } catch (e) {
    console.error("[actividad] no se pudo registrar", e);
  }
}
