import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { hashPassword, signToken, verifyPassword, verifyToken } from "@/lib/auth/crypto";
import { safeKey } from "@/lib/files";
import { middleware } from "@/middleware";

const secret = process.env.SESSION_SECRET!;

describe("7. Un visitante no accede al panel", () => {
  it("sin sesión, /admin redirige a la pantalla de ingreso", async () => {
    for (const p of ["/admin", "/admin/cotizaciones", "/admin/studio", "/api/admin/archivos/x"]) {
      const res = await middleware(new NextRequest(`http://localhost:3000${p}`));
      expect(res.status, p).toBe(307);
      expect(res.headers.get("location")).toBe("http://localhost:3000/admin/ingresar");
    }
  });

  it("una sesión falsificada o vencida tampoco entra", async () => {
    const forged = signToken({ sub: "x", email: "admin@diveka.test", exp: Date.now() + 1e6 }, "otro-secreto".padEnd(40, "y"));
    const expired = signToken({ sub: "x", email: "admin@diveka.test", exp: Date.now() - 1 }, secret);
    for (const cookie of [forged, expired, "basura"]) {
      const req = new NextRequest("http://localhost:3000/admin", { headers: { cookie: `diveka_admin=${cookie}` } });
      expect((await middleware(req)).status).toBe(307);
    }
  });

  it("con sesión válida sí entra, y el panel no se guarda en caché ni se indexa", async () => {
    const ok = signToken({ sub: "x", email: "admin@diveka.test", exp: Date.now() + 1e6 }, secret);
    const res = await middleware(new NextRequest("http://localhost:3000/admin", { headers: { cookie: `diveka_admin=${ok}` } }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("CADA operación privada del panel vuelve a verificar al administrador en el servidor", () => {
    const dir = path.resolve("src/app/admin");
    const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith("actions.ts"));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      if (f.includes("ingresar")) continue;
      const fns = [...src.matchAll(/export async function (\w+)\([^)]*\)[^{]*\{([\s\S]*?)\n\}/g)];
      expect(fns.length, f).toBeGreaterThan(0);
      for (const [, name, body] of fns) expect(body, `${f} → ${name}`).toMatch(/requireAdmin\(\)/);
    }
  });

  it("las páginas del panel exigen administrador", () => {
    const dir = path.resolve("src/app/admin/(panel)");
    const layout = fs.readFileSync(path.join(dir, "layout.tsx"), "utf8");
    expect(layout).toMatch(/requireAdmin\(\)/);
  });
});

describe("Contraseñas y sesiones", () => {
  it("la contraseña se guarda como huella, no en texto plano", () => {
    const h = hashPassword("ClaveSegura123!");
    expect(h).not.toContain("ClaveSegura123!");
    expect(verifyPassword("ClaveSegura123!", h)).toBe(true);
    expect(verifyPassword("otra", h)).toBe(false);
    expect(hashPassword("ClaveSegura123!")).not.toBe(h);
  });

  it("una ficha firmada alterada se rechaza", () => {
    const t = signToken({ a: 1 }, secret);
    expect(verifyToken(t, secret)).toEqual({ a: 1 });
    const [body, sig] = t.split(".");
    const tampered = Buffer.from(JSON.stringify({ a: 2 })).toString("base64url");
    expect(verifyToken(`${tampered}.${sig}`, secret)).toBeNull();
    expect(verifyToken(`${body}.x${sig.slice(1)}`, secret)).toBeNull();
  });

  it("las rutas de archivos no permiten salir de la carpeta", () => {
    for (const bad of ["../.env.local", "a/../../x", "/etc/passwd", "a//b", "..\\x"]) expect(() => safeKey(bad)).toThrow();
    expect(safeKey("quotes/abc/def.webp")).toBe("quotes/abc/def.webp");
  });
});

describe("15. No quedan credenciales expuestas", () => {
  it("el escáner de secretos no encuentra claves en el código", () => {
    const out = execFileSync(process.execPath, ["scripts/scan-secrets.mjs"], { encoding: "utf8" });
    expect(out).toMatch(/Sin secretos/);
  });

  it(".env.local y los datos locales están excluidos de Git", () => {
    const gi = fs.readFileSync(".gitignore", "utf8");
    expect(gi).toMatch(/^\.env\.local$/m);
    expect(gi).toMatch(/^\.data\/$/m);
  });

  it("la clave secreta de Supabase nunca se usa en código del navegador", () => {
    const dir = path.resolve("src");
    const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(tsx?)$/.test(f));
    for (const f of files) {
      const src = fs.readFileSync(path.join(dir, f), "utf8");
      if (/^["']use client["']/m.test(src)) {
        expect(src, f).not.toMatch(/SUPABASE_SECRET_KEY|ANTHROPIC_API_KEY|SESSION_SECRET|@\/lib\/env|@\/lib\/store|@\/lib\/services/);
      }
    }
  });
});
