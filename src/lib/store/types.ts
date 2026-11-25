import type { TableName, Tables } from "@/lib/domain/types";

export type Scalar = string | number | boolean | null;
export type WhereValue = Scalar | { in: Scalar[] } | { gte: string | number } | { not: Scalar };
export type Where<T> = Partial<Record<keyof T & string, WhereValue>>;

export interface ListOptions<T> {
  where?: Where<T>;
  orderBy?: { column: keyof T & string; ascending?: boolean }[];
  limit?: number;
  /** Búsqueda de texto (sin distinguir mayúsculas) en varias columnas. */
  search?: { columns: (keyof T & string)[]; term: string };
}

/**
 * Almacén de datos genérico. La lógica del negocio (src/lib/services) se escribe una sola vez
 * sobre esta interfaz, y hay dos implementaciones: local (archivo JSON) y Supabase (PostgreSQL).
 */
export interface Store {
  readonly kind: "local" | "supabase";
  list<K extends TableName>(table: K, opts?: ListOptions<Tables[K]>): Promise<Tables[K][]>;
  get<K extends TableName>(table: K, id: Tables[K]["id"]): Promise<Tables[K] | null>;
  findOne<K extends TableName>(table: K, where: Where<Tables[K]>): Promise<Tables[K] | null>;
  count<K extends TableName>(table: K, where?: Where<Tables[K]>): Promise<number>;
  insert<K extends TableName>(table: K, row: Tables[K]): Promise<Tables[K]>;
  update<K extends TableName>(table: K, id: Tables[K]["id"], patch: Partial<Tables[K]>): Promise<Tables[K]>;
  remove<K extends TableName>(table: K, id: Tables[K]["id"]): Promise<void>;
}

/** Se lanza cuando un valor que debe ser único ya existe (por ejemplo, un pedido para la misma cotización). */
export class UniqueViolationError extends Error {
  constructor(public table: string, public columns: string[]) {
    super(`Valor duplicado en ${table} (${columns.join(", ")})`);
    this.name = "UniqueViolationError";
  }
}

export class NotFoundError extends Error {
  constructor(table: string) {
    super(`No se encontró el registro en ${table}`);
    this.name = "NotFoundError";
  }
}

/** Restricciones de unicidad (las mismas que en la migración SQL). */
export const UNIQUE_KEYS: Partial<Record<TableName, string[][]>> = {
  categories: [["slug"], ["name"]],
  products: [["slug"]],
  works: [["slug"]],
  quotes: [["code"]],
  orders: [["number"], ["quote_id"]],
  quote_documents: [["number"]],
  page_views: [["day", "path", "kind"]],
};

/** La base de datos todavía no tiene una columna o tabla nueva (falta correr una migración SQL). */
export class MissingColumnError extends Error {
  constructor(public table: string) {
    super(`Falta una columna en ${table}: corre la migración SQL pendiente`);
    this.name = "MissingColumnError";
  }
}
