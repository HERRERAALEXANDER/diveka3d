/**
 * Ejecuta la migración REAL de Supabase sobre PostgreSQL embebido (PGlite) con una imitación mínima
 * de los esquemas "auth" y "storage" de Supabase. Comprueba que el SQL es válido y que las
 * políticas RLS impiden que el público lea datos privados.
 */
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
`;

const GRANTS = `
grant usage on schema auth, storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
grant execute on all functions in schema auth to anon, authenticated;
`;

let db: PGlite;
const ADMIN = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";

async function as<T>(role: "anon" | "authenticated", uid: string | null, sql: string): Promise<T[]> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${role};`);
  try {
    const r = await db.query<T>(sql);
    return r.rows;
  } finally {
    await db.exec("reset role;");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  const dir = path.resolve("supabase/migrations");
  for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
  await db.exec(GRANTS);
  await db.exec(`
    insert into auth.users values ('${ADMIN}', 'admin@example.com'), ('${OTHER}', 'otro@example.com');
    insert into public.profiles (id, role) values ('${ADMIN}', 'admin'), ('${OTHER}', 'staff');
    insert into public.products (slug, name, status) values ('visible', 'Visible', 'publicado'), ('oculto', 'Oculto', 'oculto'), ('borrador', 'Borrador', 'borrador');
    insert into public.quotes (code, name, preferred_channel, phone, product_type, description, consent_at)
      values ('COT-AAAAAA', 'Cliente', 'whatsapp', '+593991234567', 'Llavero', 'Descripción de prueba suficiente', now());
    insert into public.contacts (name, phone, preferred_channel) values ('Cliente', '+593991234567', 'whatsapp');
  `);
}, 60000);

afterAll(async () => {
  await db?.close();
});

describe("migración SQL de Supabase", () => {
  it("crea todas las tablas del plan", async () => {
    const r = await db.query<{ table_name: string }>(
      "select table_name from information_schema.tables where table_schema = 'public' order by 1",
    );
    expect(r.rows.map((x) => x.table_name)).toEqual(
      [
        "activity_log", "business_settings", "campaign_assets", "campaigns", "categories", "consents", "contacts", "media",
        "orders", "page_views", "products", "profiles", "quote_attachments", "quote_documents", "quotes", "status_history",
        "studio_design_versions", "studio_designs", "works",
      ].sort(),
    );
  });

  it("el registro de aceptación solo crece: el público no lo ve y nadie lo edita ni borra", async () => {
    await db.exec("insert into public.consents (quote_code, document, version, statement, method, origin) values ('COT-PRUEBA', 'privacidad', '1', 'texto', 'casilla', 'web')");
    await expect(as("anon", null, "select * from public.consents")).rejects.toThrow();
    expect(await as("authenticated", OTHER, "select * from public.consents")).toHaveLength(0);
    expect(await as("authenticated", ADMIN, "select * from public.consents")).toHaveLength(1);
    await expect(as("authenticated", ADMIN, "update public.consents set version = '2'")).rejects.toThrow();
    await expect(as("authenticated", ADMIN, "delete from public.consents")).rejects.toThrow();
    await db.exec("set role service_role");
    await expect(db.exec("delete from public.consents")).rejects.toThrow();
    await db.exec("reset role");
  });

  it("la cotización en PDF: el público no la ve, y una emitida no se puede cambiar", async () => {
    await db.exec(`insert into public.quote_documents (entity_type, entity_id, number, version, customer_name, items, valid_until, conditions, created_by)
      values ('quote', gen_random_uuid(), 'COT-AAAAAA-1', 1, 'Cliente', '[]', '2027-01-01', 'Condiciones', 'admin')`);
    await expect(as("anon", null, "select * from public.quote_documents")).rejects.toThrow();
    expect(await as("authenticated", OTHER, "select * from public.quote_documents")).toHaveLength(0);
    expect(await as("authenticated", ADMIN, "select * from public.quote_documents")).toHaveLength(1);
    await expect(as("authenticated", ADMIN, "update public.quote_documents set customer_name = 'X'")).rejects.toThrow();
    await db.exec("set role service_role");
    await db.exec("update public.quote_documents set customer_name = 'Cliente 2'");
    await db.exec("update public.quote_documents set issued_at = now()");
    await expect(db.exec("update public.quote_documents set customer_name = 'Otro'")).rejects.toThrow(/ya fue emitida/);
    await expect(db.exec("update public.quote_documents set issued_at = null")).rejects.toThrow(/ya fue emitida/);
    await db.exec("delete from public.quote_documents"); // derecho de eliminación
    await db.exec("reset role");
  });

  it("el público solo ve productos publicados", async () => {
    const rows = await as<{ slug: string }>("anon", null, "select slug from public.products order by slug");
    expect(rows.map((r) => r.slug)).toEqual(["visible"]);
  });

  it("el público NO puede leer cotizaciones, contactos, pedidos ni actividad", async () => {
    for (const t of ["quotes", "contacts", "orders", "activity_log", "quote_attachments", "campaigns"]) {
      const rows = await as("anon", null, `select * from public.${t}`).catch(() => []);
      expect(rows, t).toHaveLength(0);
    }
  });

  it("el público NO puede crear ni modificar productos", async () => {
    await expect(as("anon", null, "insert into public.products (slug, name) values ('x', 'Intruso')")).rejects.toThrow();
    await as("anon", null, "update public.products set name = 'Hackeado' where slug = 'visible'").catch(() => null);
    const r = await db.query<{ name: string }>("select name from public.products where slug = 'visible'");
    expect(r.rows[0].name).toBe("Visible");
  });

  it("un usuario con sesión pero sin rol de administrador tampoco ve datos privados", async () => {
    const rows = await as("authenticated", OTHER, "select * from public.quotes");
    expect(rows).toHaveLength(0);
  });

  it("el administrador ve y gestiona todo", async () => {
    const quotes = await as("authenticated", ADMIN, "select code from public.quotes");
    expect(quotes).toHaveLength(1);
    const products = await as("authenticated", ADMIN, "select slug from public.products");
    expect(products).toHaveLength(3);
  });

  it("una cotización no puede tener dos pedidos (restricción única)", async () => {
    const [{ id }] = (await db.query<{ id: string }>("select id from public.quotes limit 1")).rows;
    await db.query("insert into public.orders (number, quote_id, customer_name, description) values ('PED-1', $1, 'C', 'D')", [id]);
    await expect(
      db.query("insert into public.orders (number, quote_id, customer_name, description) values ('PED-2', $1, 'C', 'D')", [id]),
    ).rejects.toThrow(/unique|duplicate/i);
  });

  it("rechaza estados no válidos", async () => {
    await expect(db.query("update public.products set status = 'vendido' where slug = 'visible'")).rejects.toThrow();
    await expect(db.query("update public.orders set status = 'perdido'")).rejects.toThrow();
  });

  it("crea los dos cajones de archivos y el privado no es público", async () => {
    const r = await db.query<{ id: string; public: boolean }>("select id, public from storage.buckets order by id");
    expect(r.rows).toEqual([
      { id: "private-uploads", public: false },
      { id: "public-media", public: true },
    ]);
    await db.query("insert into storage.objects (bucket_id, name) values ('private-uploads', 'quotes/x/foto.webp')");
    expect(await as("anon", null, "select * from storage.objects")).toHaveLength(0);
    expect(await as("authenticated", OTHER, "select * from storage.objects")).toHaveLength(0);
    expect(await as("authenticated", ADMIN, "select * from storage.objects")).toHaveLength(1);
  });
});

describe("permisos explícitos (proyectos nuevos de Supabase)", () => {
  it("el servidor (service_role) puede leer y escribir las tablas privadas", async () => {
    await db.exec("set role service_role;");
    try {
      const r = await db.query<{ n: number }>("select count(*)::int as n from public.quotes");
      expect(r.rows[0].n).toBeGreaterThanOrEqual(1);
      await db.query("insert into public.activity_log (actor, action, entity_type, summary) values ('servidor','prueba','test','ok')");
    } finally {
      await db.exec("reset role;");
    }
  });

  it("el público solo puede LEER tablas públicas, nunca escribir en ellas", async () => {
    await expect(as("anon", null, "insert into public.categories (name, slug) values ('X1', 'x1')")).rejects.toThrow();
    await expect(as("anon", null, "insert into public.quotes (code) values ('X')")).rejects.toThrow();
  });
});
