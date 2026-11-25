import { z } from "zod";
import { totales } from "./cotizacion";
import {
  AVAILABILITY,
  CONTACT_CHANNELS,
  ORDER_STATUSES,
  PRODUCT_STATUSES,
  QUOTE_STATUSES,
  WORK_STATUSES,
} from "./types";

/** Convierte un teléfono a formato internacional (+593...). Devuelve null si no es válido. */
export function normalizePhone(raw: string): string | null {
  const s = raw.replace(/[\s\-().]/g, "");
  if (/^09\d{8}$/.test(s)) return `+593${s.slice(1)}`; // celular de Ecuador: 09XXXXXXXX
  if (/^0[2-7]\d{7}$/.test(s)) return `+593${s.slice(1)}`; // fijo de Ecuador
  if (/^(\+|00)?5939\d{8}$/.test(s)) return `+593${s.replace(/^(\+|00)?593/, "")}`;
  if (/^\+\d{8,15}$/.test(s)) return s; // otro país, con código internacional
  return null;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function todayISO(now = new Date()): string {
  // Fecha local de Ecuador (UTC-5).
  return new Date(now.getTime() - 5 * 3600_000).toISOString().slice(0, 10);
}

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: máximo ${max} caracteres.`)
    .optional()
    .transform((v) => (v ? v : null));

const lines = (maxItems: number, label: string) =>
  z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(/\r?\n/)
        .map((l) => l.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean),
    )
    .refine((arr) => arr.length <= maxItems, `${label}: máximo ${maxItems} líneas.`)
    .refine((arr) => arr.every((l) => l.length <= 160), `${label}: cada línea con máximo 160 caracteres.`);

const money = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n < 0 || n > 100000) {
        ctx.addIssue({ code: "custom", message: `${label}: escribe un valor válido, por ejemplo 12.50` });
        return z.NEVER;
      }
      return Math.round(n * 100) / 100;
    });

const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v;

const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || isDate(v), `${label}: fecha no válida.`);

const uuidOrNull = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^[0-9a-f-]{36}$/i.test(v), "Identificador no válido.");

// Casilla de formulario: si no está marcada, el navegador no envía nada (undefined) → false.
const checkbox = z
  .union([z.literal("on"), z.literal("true"), z.literal(""), z.null()])
  .optional()
  .transform((v) => v === "on" || v === "true");

// ---------------- Cotización (formulario público) ----------------
export const quoteInputSchema = z
  .object({
    name: z.string().trim().min(2, "Escribe tu nombre.").max(80, "El nombre es demasiado largo."),
    preferred_channel: z.enum(CONTACT_CHANNELS, "Elige cómo prefieres que te contactemos."),
    phone: z
      .string()
      .trim()
      .min(1, "Escribe tu número de teléfono o WhatsApp.")
      .transform((v, ctx) => {
        const p = normalizePhone(v);
        if (!p) {
          ctx.addIssue({ code: "custom", message: "Número no válido. Ejemplo: 0991234567" });
          return z.NEVER;
        }
        return p;
      }),
    email: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || z.email().safeParse(v).success, "Correo no válido."),
    instagram: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.replace(/^@/, "") : null))
      .refine((v) => v === null || /^[a-zA-Z0-9._]{1,30}$/.test(v), "Usuario de Instagram no válido."),
    product_type: z.string().trim().min(1, "Elige el tipo de producto.").max(80),
    product_id: uuidOrNull,
    description: z
      .string()
      .trim()
      .min(10, "Cuéntanos tu idea con al menos 10 caracteres.")
      .max(2000, "La descripción es demasiado larga (máximo 2000 caracteres)."),
    quantity: z
      .string()
      .trim()
      .optional()
      .transform((v, ctx) => {
        if (!v) return null;
        const n = Number(v);
        if (!Number.isInteger(n) || n < 1 || n > 10000) {
          ctx.addIssue({ code: "custom", message: "La cantidad debe ser un número entero entre 1 y 10000." });
          return z.NEVER;
        }
        return n;
      }),
    desired_date: optionalDate("Fecha deseada"),
    notes: optionalText(1000, "Observaciones"),
    accept_terms: checkbox.refine((v) => v, "Debes aceptar los términos y condiciones para enviar la solicitud."),
    accept_privacy: checkbox.refine((v) => v, "Debes aceptar la política de privacidad para enviar la solicitud."),
  })
  .superRefine((d, ctx) => {
    if (d.preferred_channel === "correo" && !d.email) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "Escribe tu correo si prefieres que te contactemos por ahí." });
    }
    if (d.preferred_channel === "instagram" && !d.instagram) {
      ctx.addIssue({ code: "custom", path: ["instagram"], message: "Escribe tu usuario de Instagram." });
    }
    if (d.desired_date && d.desired_date < todayISO()) {
      ctx.addIssue({ code: "custom", path: ["desired_date"], message: "La fecha deseada no puede ser anterior a hoy." });
    }
  });
export type QuoteInput = z.output<typeof quoteInputSchema>;

// ---------------- Producto (panel) ----------------
export const productInputSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre del producto.").max(120),
  category_id: uuidOrNull,
  short_description: optionalText(200, "Descripción corta"),
  description: optionalText(4000, "Descripción"),
  features: lines(20, "Características"),
  customization_options: lines(20, "Opciones de personalización"),
  price: money("Precio"),
  price_note: optionalText(120, "Nota de precio"),
  availability: z.enum(AVAILABILITY),
  availability_note: optionalText(160, "Nota de disponibilidad"),
  status: z.enum(PRODUCT_STATUSES),
  is_featured: checkbox,
});
export type ProductInput = z.output<typeof productInputSchema>;

// ---------------- Trabajo realizado (panel) ----------------
export const workInputSchema = z.object({
  title: z.string().trim().min(2, "Escribe el título del trabajo.").max(120),
  description: optionalText(2000, "Descripción"),
  category_id: uuidOrNull,
  linked_product_id: uuidOrNull,
  status: z.enum(WORK_STATUSES),
  is_featured: checkbox,
  completed_on: optionalDate("Fecha de realización"),
});
export type WorkInput = z.output<typeof workInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre de la categoría.").max(60),
  description: optionalText(300, "Descripción"),
  sort: z.coerce.number().int().min(0).max(999).default(0),
  is_active: checkbox,
});

// ---------------- Gestión de cotizaciones y pedidos ----------------
export const quoteUpdateSchema = z.object({
  status: z.enum(QUOTE_STATUSES),
  quoted_amount: money("Precio presupuestado"),
  internal_notes: optionalText(3000, "Notas internas"),
  note: optionalText(300, "Comentario del cambio"),
});

export const orderInputSchema = z.object({
  customer_name: z.string().trim().min(2, "Escribe el nombre del cliente.").max(80),
  customer_phone: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const p = normalizePhone(v);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "Número no válido. Ejemplo: 0991234567" });
        return z.NEVER;
      }
      return p;
    }),
  product_id: uuidOrNull,
  description: z.string().trim().min(3, "Describe el pedido.").max(2000),
  quantity: z.coerce.number("Cantidad no válida.").int("Cantidad no válida.").min(1, "Mínimo 1.").max(10000),
  approved_amount: money("Importe aprobado"),
  due_date: optionalDate("Fecha de entrega"),
  internal_notes: optionalText(3000, "Notas internas"),
});
export type OrderInput = z.output<typeof orderInputSchema>;

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: optionalText(300, "Comentario del cambio"),
});

// ---------------- Cotización en PDF ----------------
const amount = (label: string) => money(label).transform((v) => v ?? 0);

export const documentInputSchema = z
  .object({
    customer_name: z.string().trim().min(2, "Escribe el nombre del cliente.").max(80, "El nombre es demasiado largo."),
    customer_phone: z
      .string()
      .trim()
      .optional()
      .transform((v, ctx) => {
        if (!v) return null;
        const p = normalizePhone(v);
        if (!p) ctx.addIssue({ code: "custom", message: "Número no válido. Ejemplo: 0991234567" });
        return p;
      }),
    customer_email: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.toLowerCase() : null))
      .refine((v) => v === null || z.email().safeParse(v).success, "Correo no válido."),
    items: z
      .string("Agrega al menos un producto.")
      .transform((v, ctx) => {
        try {
          return JSON.parse(v) as unknown;
        } catch {
          ctx.addIssue({ code: "custom", message: "No se pudieron leer los productos." });
          return z.NEVER;
        }
      })
      .pipe(
        z
          .array(
            z.object({
              description: z.string().trim().min(2, "Cada producto necesita una descripción.").max(400, "Cada descripción admite máximo 400 caracteres."),
              quantity: z.coerce.number("Revisa las cantidades.").int("La cantidad debe ser un número entero.").min(1, "La cantidad mínima es 1.").max(10000, "La cantidad máxima es 10000."),
              unit_price: amount("Precio unitario"),
            }),
            "No se pudieron leer los productos.",
          )
          .min(1, "Agrega al menos un producto.")
          .max(20, "Máximo 20 productos por cotización."),
      ),
    discount: amount("Descuento"),
    shipping: amount("Envío"),
    deposit: amount("Anticipo"),
    delivery_date: optionalDate("Fecha de entrega"),
    delivery: optionalText(300, "Entrega"),
    payment_terms: optionalText(600, "Forma de pago"),
    valid_until: z.string().trim().refine(isDate, "Indica hasta cuándo es válida."),
    notes: optionalText(1000, "Observaciones"),
    conditions: z.string().trim().min(10, "Escribe las condiciones.").max(3000, "Condiciones: máximo 3000 caracteres."),
  })
  .superRefine((d, ctx) => {
    const { subtotal, total, saldo } = totales(d);
    if (d.discount > subtotal) ctx.addIssue({ code: "custom", path: ["discount"], message: "El descuento no puede superar el subtotal." });
    else if (total > 100000) ctx.addIssue({ code: "custom", path: ["items"], message: "El total no puede superar $100000." });
    else if (saldo < 0) ctx.addIssue({ code: "custom", path: ["deposit"], message: "El anticipo no puede superar el total." });
  });
export type DocumentInput = z.output<typeof documentInputSchema>;

// ---------------- Configuración del negocio ----------------
const optionalUrl = (label: string, host?: RegExp) =>
  z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https:\/\/[^\s]+$/.test(v), `${label}: debe empezar con https://`)
    .refine((v) => v === null || !host || host.test(new URL(v).hostname), `${label}: el enlace no corresponde a esa red social.`);

export const settingsInputSchema = z.object({
  whatsapp_number: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const p = normalizePhone(v);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "Número de WhatsApp no válido." });
        return z.NEVER;
      }
      return p.replace("+", "");
    }),
  instagram_url: optionalUrl("Instagram", /(^|\.)instagram\.com$/),
  tiktok_url: optionalUrl("TikTok", /(^|\.)tiktok\.com$/),
  facebook_url: optionalUrl("Facebook", /(^|\.)(facebook\.com|fb\.com)$/),
  contact_email: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null))
    .refine((v) => v === null || z.email().safeParse(v).success, "Correo no válido."),
  city: optionalText(80, "Ciudad"),
  about: optionalText(1500, "Presentación"),
  response_note: optionalText(200, "Nota de respuesta"),
  shipping_note: optionalText(140, "Texto de envíos"),
  shipping_confirmed: checkbox,
});

/** Convierte los errores de validación en { campo: "mensaje" } para mostrarlos junto a cada campo. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Lee un FormData como objeto de textos (los archivos se procesan por separado). */
export function formToObject(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && !(k in out)) out[k] = v;
  return out;
}
