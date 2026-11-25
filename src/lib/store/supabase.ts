import type { SupabaseClient } from "@supabase/supabase-js";
import type { TableName, Tables } from "@/lib/domain/types";
import { type ListOptions, NotFoundError, type Store, UniqueViolationError, type Where, type WhereValue, MissingColumnError } from "./types";

/**
 * Adaptador Supabase (PostgreSQL). Se usa solo en el servidor con la clave secreta, DESPUÉS de que
 * el código del servidor verificó los permisos. Las políticas RLS de la base de datos son una
 * segunda barrera por si alguien intenta usar la clave pública directamente.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = any;

function applyWhere(q: Query, where?: Where<Record<string, unknown>>): Query {
  if (!where) return q;
  for (const [key, cond] of Object.entries(where) as [string, WhereValue][]) {
    if (cond === null) q = q.is(key, null);
    else if (typeof cond === "object") {
      if ("in" in cond) q = q.in(key, cond.in);
      else if ("gte" in cond) q = q.gte(key, cond.gte);
      else if ("not" in cond) q = cond.not === null ? q.not(key, "is", null) : q.neq(key, cond.not);
    } else q = q.eq(key, cond);
  }
  return q;
}

function fail(table: string, error: { code?: string; message: string; details?: string }): never {
  if (error.code === "23505") throw new UniqueViolationError(table, [error.details ?? ""]);
  if (["PGRST204", "42703", "PGRST205", "42P01"].includes(error.code ?? "")) {
    console.warn(`[supabase] ${table}: falta una columna o tabla (migración pendiente):`, error.message);
    throw new MissingColumnError(table);
  }
  // No se reenvía el mensaje original al visitante; solo queda en el registro del servidor.
  console.error(`[supabase] ${table}:`, error.code, error.message);
  throw new Error("Error al acceder a la base de datos");
}

export class SupabaseStore implements Store {
  readonly kind = "supabase" as const;
  constructor(private db: SupabaseClient) {}

  async list<K extends TableName>(table: K, opts: ListOptions<Tables[K]> = {}) {
    let q: Query = this.db.from(table).select("*");
    q = applyWhere(q, opts.where as never);
    if (opts.search && opts.search.term.trim()) {
      // Se quitan caracteres con significado especial en el filtro para evitar inyecciones.
      const term = opts.search.term.replace(/[%,()*\\."']/g, " ").trim();
      if (term) q = q.or(opts.search.columns.map((c) => `${c}.ilike.%${term}%`).join(","));
    }
    for (const o of opts.orderBy ?? []) q = q.order(o.column, { ascending: o.ascending !== false, nullsFirst: false });
    if (opts.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) fail(table, error);
    return (data ?? []) as Tables[K][];
  }

  async get<K extends TableName>(table: K, id: Tables[K]["id"]) {
    const { data, error } = await this.db.from(table).select("*").eq("id", id).maybeSingle();
    if (error) fail(table, error);
    return (data as Tables[K]) ?? null;
  }

  async findOne<K extends TableName>(table: K, where: Where<Tables[K]>) {
    const [row] = await this.list(table, { where, limit: 1 });
    return row ?? null;
  }

  async count<K extends TableName>(table: K, where?: Where<Tables[K]>) {
    let q: Query = this.db.from(table).select("id", { count: "exact", head: true });
    q = applyWhere(q, where as never);
    const { count, error } = await q;
    if (error) fail(table, error);
    return count ?? 0;
  }

  async insert<K extends TableName>(table: K, row: Tables[K]) {
    const { data, error } = await this.db.from(table).insert(row as never).select("*").single();
    if (error) fail(table, error);
    return data as Tables[K];
  }

  async update<K extends TableName>(table: K, id: Tables[K]["id"], patch: Partial<Tables[K]>) {
    const { data, error } = await this.db.from(table).update(patch as never).eq("id", id).select("*").maybeSingle();
    if (error) fail(table, error);
    if (!data) throw new NotFoundError(table);
    return data as Tables[K];
  }

  async remove<K extends TableName>(table: K, id: Tables[K]["id"]) {
    const { error } = await this.db.from(table).delete().eq("id", id);
    if (error) fail(table, error);
  }
}
