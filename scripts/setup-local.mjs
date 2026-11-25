// Prepara la configuración local por primera vez. Uso: npm run setup:local
// Crea .env.local con un secreto aleatorio y una contraseña de administrador nueva.
import crypto from "node:crypto";
import fs from "node:fs";

const FILE = ".env.local";
if (fs.existsSync(FILE)) {
  console.log(".env.local ya existe; no se modificó. Para cambiar la contraseña usa: npm run admin:password");
  process.exit(0);
}

function hash(password) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt:16384:8:1:${salt.toString("base64url")}:${h.toString("base64url")}`;
}

const password = crypto.randomBytes(9).toString("base64url");
const email = "admin@diveka.local";
let text = fs.readFileSync(".env.example", "utf8");
text = text
  .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${crypto.randomBytes(32).toString("base64url")}`)
  .replace(/^ADMIN_EMAIL=.*$/m, `ADMIN_EMAIL=${email}`)
  .replace(/^ADMIN_PASSWORD_HASH=.*$/m, `ADMIN_PASSWORD_HASH=${hash(password)}`);
fs.writeFileSync(FILE, text);

console.log("Listo. Se creó .env.local (archivo privado, no se sube a Internet).");
console.log("");
console.log("  Acceso al panel (http://localhost:3000/admin):");
console.log(`    Correo:     ${email}`);
console.log(`    Contraseña: ${password}`);
console.log("");
console.log("  Anota la contraseña en un lugar seguro. Solo se muestra esta vez.");
