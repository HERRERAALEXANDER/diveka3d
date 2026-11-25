// Guarda el TOKEN del bot de Telegram que esté COPIADO en el portapapeles dentro de .env.local.
// Uso: copia el token que te dio @BotFather y ejecuta: npm run telegram:token
// Nunca muestra el token completo en pantalla.
import { execSync } from "node:child_process";
import fs from "node:fs";

const FILE = ".env.local";
if (!fs.existsSync(FILE)) {
  console.error("No existe .env.local. Ejecuta primero: npm run setup:local");
  process.exit(1);
}

let clip = "";
try {
  clip = execSync('powershell -NoProfile -Command "Get-Clipboard -Raw"', { encoding: "utf8" }).trim();
} catch {
  console.error("No se pudo leer el portapapeles.");
  process.exit(1);
}
if (!clip) {
  console.error("El portapapeles está vacío. En Telegram, toca el token que te dio @BotFather para copiarlo.");
  process.exit(1);
}
// Acepta el token solo o el mensaje completo de @BotFather: se busca el token dentro del texto copiado.
const found = clip.match(/\b\d{6,12}:[A-Za-z0-9_-]{30,}\b/);
if (!found) {
  console.error("No se guardó nada: en lo copiado no hay ningún token de bot (se ve como 1234567890:AAH…).");
  console.error("Si lo copiaste en el CELULAR, la computadora no lo ve: abre Telegram en la computadora (web.telegram.org o Telegram Desktop), entra al chat con BotFather y copia el mensaje desde ahí.");
  process.exit(1);
}
clip = found[0];

// Comprobar con Telegram que el token es válido.
const r = await fetch(`https://api.telegram.org/bot${clip}/getMe`).then((x) => x.json()).catch(() => null);
if (!r?.ok) {
  console.error("Telegram dice que ese token no es válido. Vuelve a copiarlo desde @BotFather.");
  process.exit(1);
}

let text = fs.readFileSync(FILE, "utf8");
text = /^TELEGRAM_BOT_TOKEN=.*$/m.test(text)
  ? text.replace(/^TELEGRAM_BOT_TOKEN=.*$/m, `TELEGRAM_BOT_TOKEN=${clip}`)
  : `${text.trimEnd()}\n\n# Avisos de nuevas cotizaciones por Telegram\nTELEGRAM_BOT_TOKEN=${clip}\n`;
fs.writeFileSync(FILE, text);

try {
  execSync('powershell -NoProfile -Command "Set-Clipboard -Value $null"');
} catch {
  /* no es grave */
}
console.log(`Listo: token guardado (bot @${r.result.username}). Se borró del portapapeles.`);
console.log(`Ahora abre Telegram, busca @${r.result.username}, pulsa INICIAR y escríbele "hola". Después ejecuta: npm run telegram:vincular`);
