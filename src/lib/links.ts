/** Enlaces a WhatsApp con mensaje prellenado. Nunca se envía nada automáticamente: la persona decide. */
export function whatsappLink(number: string, message?: string): string {
  const digits = number.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function productWhatsappMessage(productName: string, productUrl?: string): string {
  return `Hola DIVEKA, me interesa el producto "${productName}".${productUrl ? ` ${productUrl}` : ""} ¿Me pueden dar más información?`;
}

export function workWhatsappMessage(workTitle: string): string {
  return `Hola DIVEKA, vi el trabajo "${workTitle}" en su web y quiero algo parecido. ¿Me pueden cotizar?`;
}

export const GENERAL_WHATSAPP_MESSAGE = "Hola DIVEKA, quiero cotizar una impresión 3D personalizada.";

/** Muestra el número en formato local: 0993 459 564 */
export function displayPhone(international: string): string {
  const d = international.replace(/\D/g, "");
  if (d.startsWith("593") && d.length === 12) {
    const local = `0${d.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return `+${d}`;
}

export function formatMoney(n: number | null): string | null {
  if (n === null || n === undefined) return null;
  return `$${n.toFixed(2)}`;
}

/** "MODELOS A ESCALA" se lee como "Modelos a escala"; los nombres que no están todo en mayúsculas no cambian. */
export const sentenceCase = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s);
