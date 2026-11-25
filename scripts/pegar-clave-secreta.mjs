// Guarda la clave secreta de Supabase que esté COPIADA en el portapapeles dentro de .env.local.
// Uso: copia la clave en Supabase y ejecuta: npm run clave:secreta
// Nunca muestra la clave en pantalla.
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
  console.error("El portapapeles está vacío. En Supabase pulsa el ojo para mostrar la clave y luego el botón de copiar.");
  process.exit(1);
}
if (/\s/.test(clip) || !/^sb_secret_[A-Za-z0-9_-]{10,}$/.test(clip)) {
  const hint = clip.startsWith("sb_publishable_")
    ? "Lo copiado es la clave PUBLICABLE, no la secreta."
    : clip.startsWith("eyJ")
      ? "Lo copiado parece una clave antigua (JWT). Usa la que empieza con sb_secret_."
      : "Lo copiado no parece una clave secreta de Supabase (debe empezar con sb_secret_).";
  console.error(`No se guardó nada. ${hint}`);
  process.exit(1);
}

const text = fs.readFileSync(FILE, "utf8");
const next = /^SUPABASE_SECRET_KEY=.*$/m.test(text)
  ? text.replace(/^SUPABASE_SECRET_KEY=.*$/m, `SUPABASE_SECRET_KEY=${clip}`)
  : `${text.trimEnd()}\nSUPABASE_SECRET_KEY=${clip}\n`;
fs.writeFileSync(FILE, next);

try {
  execSync('powershell -NoProfile -Command "Set-Clipboard -Value $null"');
} catch {
  /* no es grave */
}
console.log(`Listo: clave secreta guardada en .env.local (sb_secret_…${clip.slice(-4)}). Se borró del portapapeles.`);
