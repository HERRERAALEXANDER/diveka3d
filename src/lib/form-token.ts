import "server-only";
import { signToken, verifyToken } from "@/lib/auth/crypto";
import { env } from "@/lib/env";

/**
 * Ficha anti-bots para formularios públicos: registra cuándo se mostró el formulario.
 * Un envío en menos de 3 segundos o con la ficha alterada se considera automatizado.
 */
export function issueFormToken(): string {
  return signToken({ t: Date.now() }, env.sessionSecret);
}

export function checkFormToken(token: string | null | undefined): "ok" | "fast" | "invalid" | "expired" {
  const p = verifyToken<{ t: number }>(token ?? "", env.sessionSecret);
  if (!p || typeof p.t !== "number") return "invalid";
  const age = Date.now() - p.t;
  if (age < 3000) return "fast";
  if (age > 6 * 3600_000) return "expired";
  return "ok";
}
