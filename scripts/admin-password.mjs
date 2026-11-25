// Cambia la contraseña del administrador en modo local. Uso: npm run admin:password -- "NuevaClave"
// Si no escribes una, se genera una aleatoria. Solo se guarda la huella (nunca la contraseña).
import crypto from "node:crypto";
import fs from "node:fs";

const FILE = ".env.local";
if (!fs.existsSync(FILE)) {
  console.error("Primero ejecuta: npm run setup:local");
  process.exit(1);
}
const password = process.argv[2] || crypto.randomBytes(9).toString("base64url");
if (password.length < 10) {
  console.error("La contraseña debe tener al menos 10 caracteres.");
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const h = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
const value = `scrypt:16384:8:1:${salt.toString("base64url")}:${h.toString("base64url")}`;
const text = fs.readFileSync(FILE, "utf8");
fs.writeFileSync(
  FILE,
  /^ADMIN_PASSWORD_HASH=.*$/m.test(text)
    ? text.replace(/^ADMIN_PASSWORD_HASH=.*$/m, `ADMIN_PASSWORD_HASH=${value}`)
    : `${text}\nADMIN_PASSWORD_HASH=${value}\n`,
);
console.log("Contraseña actualizada. Reinicia la web (Ctrl+C y npm run dev).");
if (!process.argv[2]) console.log(`Nueva contraseña: ${password}  (anótala; solo se muestra esta vez)`);
