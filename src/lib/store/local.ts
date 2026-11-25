import fs from "node:fs";
import path from "node:path";
import type { TableName, Tables } from "@/lib/domain/types";
import {
  type ListOptions,
  NotFoundError,
  type Store,
  UNIQUE_KEYS,
  UniqueViolationError,
  type Where,
  type WhereValue,
} from "./types";

/**
 * ADAPTADOR DE DESARROLLO LOCAL.
 * Guarda todo en un archivo JSON dentro de la carpeta .data. Sirve para trabajar y probar sin
 * servicios externos. No es para producción: en Internet se usa Supabase (DATA_BACKEND=supabase).
 * Usa operaciones síncronas de archivo para que cada escritura sea atómica dentro del proceso.
 */
type DB = { [K in TableName]?: Tables[K][] };

function matches(row: Record<string, unknown>, where?: Where<Record<string, unknown>>): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where) as [string, WhereValue][]) {
    const v = row[key] ?? null;
    if (cond !== null && typeof cond === "object") {
      if ("in" in cond) {
        if (!cond.in.includes(v as never)) return false;
      } else if ("gte" in cond) {
        if (v === null || (v as string | number) < cond.gte) return false;
      } else if ("not" in cond) {
        if (v === cond.not) return false;
      }
    } else if (v !== cond) return false;
  }
  return true;
}

export class LocalStore implements Store {
  readonly kind = "local" as const;
  private file: string;

  constructor(dir: string) {
    fs.mkdirSync(dir, { recursive: true });
    this.file = path.join(dir, "db.json");
  }

  private read(): DB {
    if (!fs.existsSync(this.file)) return {};
    return JSON.parse(fs.readFileSync(this.file, "utf8")) as DB;
  }

  private write(db: DB) {
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, this.file);
  }

  private checkUnique<K extends TableName>(table: K, rows: Tables[K][], row: Tables[K]) {
    for (const cols of UNIQUE_KEYS[table] ?? []) {
      const r = row as unknown as Record<string, unknown>;
      if (cols.some((c) => r[c] === null || r[c] === undefined)) continue;
      const dup = rows.find(
        (o) => o.id !== row.id && cols.every((c) => (o as unknown as Record<string, unknown>)[c] === r[c]),
      );
      if (dup) throw new UniqueViolationError(table, cols);
    }
  }

  async list<K extends TableName>(table: K, opts: ListOptions<Tables[K]> = {}): Promise<Tables[K][]> {
    let rows = (this.read()[table] ?? []) as Tables[K][];
    rows = rows.filter((r) => matches(r as never, opts.where as never));
    if (opts.search && opts.search.term.trim()) {
      const term = opts.search.term.trim().toLowerCase();
      rows = rows.filter((r) =>
        opts.search!.columns.some((c) => String((r as never)[c] ?? "").toLowerCase().includes(term)),
      );
    }
    for (const o of [...(opts.orderBy ?? [])].reverse()) {
      const dir = o.ascending === false ? -1 : 1;
      rows = [...rows].sort((a, b) => {
        const av = (a as never)[o.column] as unknown as string | number | null;
        const bv = (b as never)[o.column] as unknown as string | number | null;
        if (av === bv) return 0;
        if (av === null) return 1;
        if (bv === null) return -1;
        return av < bv ? -dir : dir;
      });
    }
    if (opts.limit) rows = rows.slice(0, opts.limit);
    return structuredClone(rows);
  }

  async get<K extends TableName>(table: K, id: Tables[K]["id"]) {
    const row = (this.read()[table] ?? []).find((r) => r.id === id);
    return row ? (structuredClone(row) as Tables[K]) : null;
  }

  async findOne<K extends TableName>(table: K, where: Where<Tables[K]>) {
    const [row] = await this.list(table, { where, limit: 1 });
    return row ?? null;
  }

  async count<K extends TableName>(table: K, where?: Where<Tables[K]>) {
    return (await this.list(table, { where })).length;
  }

  async insert<K extends TableName>(table: K, row: Tables[K]) {
    const db = this.read();
    const rows = (db[table] ?? []) as Tables[K][];
    this.checkUnique(table, rows, row);
    if (rows.some((r) => r.id === row.id)) throw new UniqueViolationError(table, ["id"]);
    (db as Record<string, unknown[]>)[table] = [...rows, row];
    this.write(db);
    return structuredClone(row);
  }

  async update<K extends TableName>(table: K, id: Tables[K]["id"], patch: Partial<Tables[K]>) {
    const db = this.read();
    const rows = (db[table] ?? []) as Tables[K][];
    const idx = rows.findIndex((r) => r.id === id);
    if (idx < 0) throw new NotFoundError(table);
    const next = { ...rows[idx], ...patch, id } as Tables[K];
    this.checkUnique(table, rows, next);
    rows[idx] = next;
    (db as Record<string, unknown[]>)[table] = rows;
    this.write(db);
    return structuredClone(next);
  }

  async remove<K extends TableName>(table: K, id: Tables[K]["id"]) {
    const db = this.read();
    (db as Record<string, unknown[]>)[table] = ((db[table] ?? []) as Tables[K][]).filter((r) => r.id !== id);
    this.write(db);
  }
}
