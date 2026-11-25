// Busca claves o contraseñas escritas por error en el código. Uso: npm run secrets:scan
import fs from "node:fs";
import path from "node:path";

const ROOTS = ["src", "scripts", "supabase", "tests", "docs", "README.md", "next.config.ts", ".env.example", "package.json"];
const PATTERNS = [
  [/sb_secret_[A-Za-z0-9_-]{10,}/, "clave secreta de Supabase"],
  [/\b\d{8,12}:AA[A-Za-z0-9_-]{30,}\b/, "token de bot de Telegram"],
  [/sk-ant-[A-Za-z0-9_-]{10,}/, "clave de Anthropic"],
  [/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJpc3Mi[A-Za-z0-9_-]{20,}/, "JWT de Supabase (service_role/anon)"],
  [/-----BEGIN (RSA |EC )?PRIVATE KEY-----/, "clave privada"],
  [/scrypt:\d+:\d+:\d+:[A-Za-z0-9_-]{16,}:[A-Za-z0-9_-]{40,}/, "huella de contraseña"],
  [/postgres(ql)?:\/\/[^:\s]+:[^@\s]{6,}@/, "cadena de conexión con contraseña"],
];

function* walk(p) {
  if (!fs.existsSync(p)) return;
  const st = fs.statSync(p);
  if (st.isFile()) return yield p;
  for (const e of fs.readdirSync(p)) {
    if (["node_modules", ".next", ".data"].includes(e)) continue;
    yield* walk(path.join(p, e));
  }
}

const hits = [];
for (const root of ROOTS) {
  for (const file of walk(root)) {
    if (/\.(png|jpe?g|webp|ico|woff2?)$/i.test(file) || file.endsWith("scan-secrets.mjs")) continue;
    const text = fs.readFileSync(file, "utf8");
    for (const [re, label] of PATTERNS) if (re.test(text)) hits.push(`${file}: posible ${label}`);
  }
}
if (hits.length) {
  console.error("¡ATENCIÓN! Se encontraron posibles secretos:\n" + hits.join("\n"));
  process.exit(1);
}
console.log("Sin secretos expuestos en el código revisado.");
