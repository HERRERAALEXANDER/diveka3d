import "server-only";
import path from "node:path";

/** Lectura central de la configuración del servidor (variables de entorno). */
export const env = {
  get backend(): "local" | "supabase" {
    return process.env.DATA_BACKEND === "supabase" ? "supabase" : "local";
  },
  get siteUrl() {
    return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  },
  get indexing() {
    return process.env.SITE_INDEXING === "true";
  },
  get sessionSecret() {
    const s = process.env.SESSION_SECRET;
    if (!s || s.length < 32) {
      throw new Error("Falta SESSION_SECRET (mínimo 32 caracteres) en .env.local. Ejecuta: npm run setup:local");
    }
    return s;
  },
  get localDataDir() {
    return path.resolve(/* turbopackIgnore: true */ process.env.LOCAL_DATA_DIR || ".data");
  },
  get adminEmail() {
    return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  },
  get adminPasswordHash() {
    return process.env.ADMIN_PASSWORD_HASH || "";
  },
  get supabaseUrl() {
    return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  },
  get supabasePublishableKey() {
    return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  },
  get supabaseSecretKey() {
    return process.env.SUPABASE_SECRET_KEY || "";
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
};
