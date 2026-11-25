import "server-only";

/**
 * AVISOS POR TELEGRAM (gratis, automáticos).
 * Cada nueva solicitud de cotización envía un mensaje al chat del dueño.
 * Configuración en .env.local: TELEGRAM_BOT_TOKEN y TELEGRAM_CHAT_ID (con `npm run telegram:token` y `npm run telegram:vincular`).
 * Si no está configurado, no hace nada. Si Telegram falla, la cotización igual se guarda (nunca bloquea al cliente).
 */

export function telegramConfigured() {
  return !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Escapa y acorta sin partir un emoji ni un símbolo escapado: Telegram rechaza el mensaje entero si queda cortado. */
function short(s: string, max: number) {
  let chars = [...s.toWellFormed()];
  while (escapeHtml(chars.join("")).length > max) chars = chars.slice(0, Math.floor(chars.length * 0.9));
  return escapeHtml(chars.join(""));
}

export async function sendTelegram(html: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chat, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) console.error("[telegram] no se envió el aviso:", r.status);
    return r.ok;
  } catch (e) {
    console.error("[telegram] no se envió el aviso:", e instanceof Error ? e.message : e);
    return false;
  }
}

const CHANNEL: Record<string, string> = { whatsapp: "WhatsApp", llamada: "Llamada", instagram: "Instagram", correo: "Correo" };

export interface QuoteNotice {
  id: string;
  code: string;
  name: string;
  phone: string;
  channel: string;
  email?: string | null;
  instagram?: string | null;
  product_type: string;
  description: string;
  quantity?: string | number | null;
  desired_date?: string | null;
  photos: number;
  panelUrl: string;
}

/** Mensaje del aviso de una nueva cotización (todos los datos los escribió el cliente). */
export function quoteNoticeHtml(q: QuoteNotice) {
  const e = escapeHtml;
  const digits = q.phone.replace(/\D/g, "");
  const lines = [
    `🆕 <b>Nueva solicitud ${e(q.code)}</b>`,
    "",
    `👤 <b>${short(q.name, 300)}</b>`,
    `📱 ${e(q.phone)}${digits ? ` · <a href="https://wa.me/${digits}">Responder por WhatsApp</a>` : ""}`,
    `💬 Prefiere: ${e(CHANNEL[q.channel] ?? q.channel)}`,
    q.email ? `✉️ ${e(q.email)}` : "",
    q.instagram ? `📷 ${e(q.instagram)}` : "",
    "",
    `🧩 <b>${short(q.product_type, 300)}</b>`,
    short(q.description, 2400),
    q.quantity ? `🔢 Cantidad: ${e(String(q.quantity))}` : "",
    q.desired_date ? `📅 Fecha deseada: ${e(q.desired_date)}` : "",
    q.photos ? `🖼️ ${q.photos} foto(s) de referencia` : "",
    "",
    `<a href="${e(q.panelUrl)}">Abrir en el panel</a>`,
  ];
  return lines.filter((l, i, a) => l !== "" || (a[i - 1] !== "" && i < a.length - 1)).join("\n");
}
