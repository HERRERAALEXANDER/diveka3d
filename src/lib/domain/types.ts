// Tipos de datos del negocio. Los nombres de campos coinciden con las columnas de la base de datos
// (supabase/migrations) para no necesitar traducciones entre capas.

export type ID = string;
export type ISODate = string; // fecha y hora ISO 8601

export const PRODUCT_STATUSES = ["borrador", "publicado", "oculto"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const AVAILABILITY = ["bajo_pedido", "disponible", "no_disponible"] as const;
export type Availability = (typeof AVAILABILITY)[number];

export const WORK_STATUSES = ["publicado", "oculto"] as const;
export type WorkStatus = (typeof WORK_STATUSES)[number];

export const QUOTE_STATUSES = ["nueva", "en_revision", "cotizada", "aceptada", "rechazada", "cancelada"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const ORDER_STATUSES = [
  "pendiente_confirmar",
  "confirmado",
  "en_preparacion",
  "en_impresion",
  "en_acabado",
  "listo",
  "entregado",
  "cancelado",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const CONTACT_CHANNELS = ["whatsapp", "llamada", "instagram", "correo"] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export const MEDIA_OWNERS = ["product", "work", "brand"] as const;
export type MediaOwner = (typeof MEDIA_OWNERS)[number];

export interface BusinessSettings {
  id: number; // siempre 1
  business_name: string;
  slogan: string;
  whatsapp_number: string; // formato internacional sin "+", ej. 593993459564
  instagram_url: string | null;
  tiktok_url: string | null;
  facebook_url: string | null;
  contact_email: string | null;
  city: string | null;
  about: string | null;
  response_note: string | null;
  logo_path: string | null;
  hero_video_path?: string | null;
  /** Texto de cobertura de envíos (solo se usa en publicidades si shipping_confirmed = true). */
  shipping_note?: string | null;
  shipping_confirmed?: boolean;
  /** DIVEKA Studio: enlaces a herramientas externas de imágenes (clave → dirección https). */
  studio_links?: Record<string, string> | null;
  updated_at: ISODate;
}

export interface Category {
  id: ID;
  name: string;
  slug: string;
  description: string | null;
  sort: number;
  is_active: boolean;
  created_at: ISODate;
}

export interface Product {
  id: ID;
  slug: string;
  name: string;
  category_id: ID | null;
  short_description: string | null;
  description: string | null;
  features: string[];
  customization_options: string[];
  price: number | null; // solo lo ingresa el administrador
  price_note: string | null;
  availability: Availability;
  availability_note: string | null;
  status: ProductStatus;
  is_featured: boolean;
  published_at: ISODate | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Media {
  id: ID;
  owner_type: MediaOwner;
  owner_id: ID | null;
  path_lg: string;
  path_sm: string;
  width: number;
  height: number;
  alt: string | null;
  sort: number;
  use_in_marketing: boolean;
  created_at: ISODate;
}

export interface Work {
  id: ID;
  slug: string;
  title: string;
  description: string | null;
  category_id: ID | null;
  linked_product_id: ID | null;
  status: WorkStatus;
  is_featured: boolean;
  completed_on: string | null; // AAAA-MM-DD
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Contact {
  id: ID;
  name: string;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  preferred_channel: ContactChannel;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Quote {
  id: ID;
  code: string;
  contact_id: ID | null;
  name: string;
  preferred_channel: ContactChannel;
  phone: string;
  email: string | null;
  instagram: string | null;
  product_type: string;
  product_id: ID | null;
  description: string;
  quantity: number | null;
  desired_date: string | null;
  notes: string | null;
  consent_at: ISODate;
  status: QuoteStatus;
  quoted_amount: number | null;
  internal_notes: string | null;
  source: string;
  created_at: ISODate;
  updated_at: ISODate;
}

/** Constancia de aceptación: una fila por documento. */
export interface Consent {
  id: ID;
  quote_id: ID | null;
  quote_code: string;
  document: "terminos" | "privacidad";
  version: string;
  statement: string;
  method: string;
  origin: string;
  ip_hash: string | null;
  user_agent: string | null;
  accepted_at: ISODate;
}

export interface QuoteAttachment {
  id: ID;
  quote_id: ID;
  path: string;
  original_name: string;
  content_type: string;
  size_bytes: number;
  width: number;
  height: number;
  created_at: ISODate;
}

export interface Order {
  id: ID;
  number: string;
  quote_id: ID | null;
  contact_id: ID | null;
  customer_name: string;
  customer_phone: string | null;
  product_id: ID | null;
  description: string;
  quantity: number;
  approved_amount: number | null;
  due_date: string | null;
  delivered_at: ISODate | null;
  status: OrderStatus;
  internal_notes: string | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface QuoteDocumentItem {
  description: string;
  quantity: number;
  unit_price: number;
}

/** Cotización formal en PDF: una fila por versión. Con issued_at ya no se edita. */
export interface QuoteDocument {
  id: ID;
  entity_type: "quote" | "order";
  entity_id: ID;
  number: string;
  version: number;
  customer_name: string;
  customer_phone: string | null;
  customer_email: string | null;
  items: QuoteDocumentItem[];
  discount: number;
  shipping: number;
  deposit: number;
  delivery_date: string | null;
  delivery: string | null;
  payment_terms: string | null;
  valid_until: string;
  notes: string | null;
  conditions: string;
  issued_at: ISODate | null;
  created_by: string;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface StatusHistory {
  id: ID;
  entity_type: "quote" | "order";
  entity_id: ID;
  from_status: string | null;
  to_status: string;
  note: string | null;
  actor: string;
  created_at: ISODate;
}

export interface ActivityLog {
  id: ID;
  actor: string;
  action: string;
  entity_type: string;
  entity_id: ID | null;
  summary: string;
  created_at: ISODate;
}

export interface PageView {
  id: ID;
  day: string; // AAAA-MM-DD
  path: string;
  kind: "view" | "whatsapp_click" | "instagram_click" | "tiktok_click";
  count: number;
}

export interface Profile {
  id: ID;
  full_name: string | null;
  role: "admin" | "staff";
  created_at: ISODate;
}

export interface Tables {
  business_settings: BusinessSettings;
  categories: Category;
  products: Product;
  media: Media;
  works: Work;
  contacts: Contact;
  quotes: Quote;
  quote_attachments: QuoteAttachment;
  consents: Consent;
  orders: Order;
  quote_documents: QuoteDocument;
  status_history: StatusHistory;
  activity_log: ActivityLog;
  page_views: PageView;
  profiles: Profile;
}
export type TableName = keyof Tables;
