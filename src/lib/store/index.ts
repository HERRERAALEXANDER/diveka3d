import "server-only";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { LocalStore } from "./local";
import { SupabaseStore } from "./supabase";
import type { Store } from "./types";

let override: Store | null = null;
let cached: { key: string; store: Store } | null = null;

/** Devuelve el almacén configurado (local o Supabase). */
export function getStore(): Store {
  if (override) return override;
  const key = env.backend === "supabase" ? "supabase" : `local:${env.localDataDir}`;
  if (cached?.key !== key) {
    cached = { key, store: env.backend === "supabase" ? new SupabaseStore(supabaseAdmin()) : new LocalStore(env.localDataDir) };
  }
  return cached.store;
}

/** Solo para pruebas automatizadas. */
export function setStoreForTests(store: Store | null) {
  override = store;
}

export * from "./types";
