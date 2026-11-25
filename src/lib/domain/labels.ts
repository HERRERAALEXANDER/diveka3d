import type {
  Availability,
  ContactChannel,
  OrderStatus,
  ProductStatus,
  QuoteStatus,
} from "./types";

export const PRODUCT_STATUS_LABEL: Record<ProductStatus, string> = {
  borrador: "Borrador (no se ve en la web)",
  publicado: "Publicado",
  oculto: "Oculto",
};

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  bajo_pedido: "Se fabrica bajo pedido",
  disponible: "Disponible",
  no_disponible: "No disponible por ahora",
};

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  nueva: "Nueva",
  en_revision: "En revisión",
  cotizada: "Cotizada",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
  cancelada: "Cancelada",
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente_confirmar: "Pendiente de confirmar",
  confirmado: "Confirmado",
  en_preparacion: "En diseño",
  en_impresion: "En impresión",
  en_acabado: "En acabado",
  listo: "Listo para entregar",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export const CONTACT_CHANNEL_LABEL: Record<ContactChannel, string> = {
  whatsapp: "WhatsApp",
  llamada: "Llamada telefónica",
  instagram: "Instagram",
  correo: "Correo electrónico",
};

/** Listas de la cotización en PDF. Para otro caso, el panel deja escribir. */
export const PAYMENT_OPTIONS = [
  "TRANSFERENCIA BANCARIA",
  "DEPÓSITO BANCARIO",
  "EFECTIVO",
  "EFECTIVO AL RECOGER",
  "ANTICIPO POR TRANSFERENCIA Y SALDO AL RECOGER",
  "ANTICIPO Y SALDO POR TRANSFERENCIA",
];
export const DELIVERY_OPTIONS = ["RETIRO EN QUITO, COORDINADO POR WHATSAPP", "ENTREGA EN QUITO", "ENVÍO A OTRA CIUDAD DEL ECUADOR"];

/** Etapas "en fabricación" para el resumen del panel. */
export const ORDER_IN_PRODUCTION: OrderStatus[] = ["en_preparacion", "en_impresion", "en_acabado"];
export const ORDER_PENDING: OrderStatus[] = ["pendiente_confirmar", "confirmado"];
