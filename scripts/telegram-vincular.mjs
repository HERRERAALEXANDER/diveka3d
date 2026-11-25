// Vincula TU chat de Telegram con el bot: busca el último mensaje que le escribiste al bot,
// guarda tu número de chat en .env.local y te envía un mensaje de prueba.
// Uso: escríbele "hola" a tu bot en Telegram y luego ejecuta: npm run telegram:vincular
import fs from "node:fs";

const FILE = ".env.local";
const text = fs.existsSync(FILE) ? fs.readFileSync(FILE, "utf8") : "";
const token = text.match(/^TELEGRAM_BOT_TOKEN=(.+)$/m)?.[1]?.trim();
if (!token) {
  console.error("Primero guarda el token del bot: npm run telegram:token");
  process.exit(1);
}
const api = (m, body) =>
  fetch(`https://api.telegram.org/bot${token}/${m}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  }).then((r) => r.json());

const up = await api("getUpdates", { limit: 50 }).catch(() => null);
if (!up?.ok) {
  console.error("No se pudo consultar a Telegram. Revisa tu conexión a Internet.");
  process.exit(1);
}
const msgs = up.result.map((u) => u.message).filter((m) => m?.chat?.type === "private");
const last = msgs[msgs.length - 1];
if (!last) {
  console.error("Todavía no hay mensajes. En Telegram abre tu bot, pulsa INICIAR, escríbele \"hola\" y vuelve a ejecutar: npm run telegram:vincular");
  process.exit(1);
}
const chatId = String(last.chat.id);
const who = [last.chat.first_name, last.chat.last_name].filter(Boolean).join(" ") || last.chat.username || "tu cuenta";

const next = /^TELEGRAM_CHAT_ID=.*$/m.test(text) ? text.replace(/^TELEGRAM_CHAT_ID=.*$/m, `TELEGRAM_CHAT_ID=${chatId}`) : `${text.trimEnd()}\nTELEGRAM_CHAT_ID=${chatId}\n`;
fs.writeFileSync(FILE, next);

const sent = await api("sendMessage", {
  chat_id: chatId,
  text: "✅ Listo. Aquí te llegarán los avisos de cada nueva solicitud de cotización de DIVEKA Impresiones 3D.",
});
if (!sent?.ok) {
  console.error("Se guardó tu chat, pero no se pudo enviar el mensaje de prueba. Vuelve a intentarlo.");
  process.exit(1);
}
console.log(`Listo: vinculado con ${who}. Revisa tu Telegram: te llegó un mensaje de prueba.`);
