// Cambia la contraseña del panel (cuenta de Supabase). Se escribe oculta en esta ventana y no se guarda en ningún archivo.
// Uso: npm run clave:panel
import fs from "node:fs";
import readline from "node:readline";

const MIN = 12;
const texto = fs.readFileSync(process.argv[2] ?? ".env.local", "utf8");
const dato = (k) => texto.match(new RegExp(`^${k}=(.+)$`, "m"))?.[1].trim();
const url = dato("NEXT_PUBLIC_SUPABASE_URL");
const publica = dato("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secreta = dato("SUPABASE_SECRET_KEY");
if (!url || !publica || !secreta) {
  console.error("Faltan datos de Supabase en .env.local.");
  process.exit(1);
}
const admin = { apikey: secreta, Authorization: `Bearer ${secreta}`, "Content-Type": "application/json" };

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let oculto = false;
const original = rl._writeToOutput?.bind(rl);
// Mientras se escribe la contraseña solo se ven asteriscos.
if (original) rl._writeToOutput = (s) => (oculto ? process.stdout.write(/^[\r\n]+$/.test(s) ? s : "") : original(s));
const lineas = rl[Symbol.asyncIterator]();
async function preguntar(mensaje) {
  process.stdout.write(mensaje);
  oculto = true;
  const { value } = await lineas.next();
  oculto = false;
  process.stdout.write("\n");
  return value ?? "";
}

async function api(ruta, opciones) {
  const r = await fetch(`${url}/auth/v1/${ruta}`, { ...opciones, signal: AbortSignal.timeout(15000) });
  return { ok: r.ok, datos: await r.json().catch(() => ({})) };
}

async function cambiar() {
  const { ok, datos } = await api("admin/users", { headers: admin });
  if (!ok) throw new Error("Supabase no aceptó la clave del servidor.");
  if (datos.users?.length !== 1) throw new Error(`Se esperaba una sola cuenta y hay ${datos.users?.length ?? 0}. No se cambió nada.`);
  const [cuenta] = datos.users;
  console.log(`\nCuenta del panel: ${cuenta.email}`);
  console.log(`Escribe la contraseña NUEVA (mínimo ${MIN} caracteres). Por seguridad no se ve al escribir.\n`);
  for (;;) {
    const clave = await preguntar("Contraseña nueva: ");
    if (clave.length < MIN || clave.length > 72 || clave !== clave.trim()) {
      console.log(`Debe tener entre ${MIN} y 72 caracteres, sin espacios al inicio ni al final. Intenta otra vez.\n`);
      if (!clave) return 1;
      continue;
    }
    if (clave !== (await preguntar("Escríbela otra vez: "))) {
      console.log("No coinciden. Intenta otra vez.\n");
      continue;
    }
    const cambio = await api(`admin/users/${cuenta.id}`, { method: "PUT", headers: admin, body: JSON.stringify({ password: clave }) });
    if (!cambio.ok) {
      console.log(`Supabase no la aceptó: ${cambio.datos.msg ?? "error"}. Prueba con otra.\n`);
      continue;
    }
    const prueba = await api("token?grant_type=password", { method: "POST", headers: { apikey: publica, "Content-Type": "application/json" }, body: JSON.stringify({ email: cuenta.email, password: clave }) });
    if (!prueba.ok) throw new Error("Se cambió, pero la prueba de ingreso falló. Ejecuta esto otra vez.");
    // Cierra todas las sesiones abiertas: quien tuviera la contraseña anterior queda fuera.
    const salida = await fetch(`${url}/auth/v1/logout?scope=global`, { method: "POST", headers: { apikey: publica, Authorization: `Bearer ${prueba.datos.access_token}` }, signal: AbortSignal.timeout(15000) });
    console.log("\nLISTO: contraseña cambiada y comprobada.");
    console.log(salida.ok ? "Se cerraron las sesiones anteriores." : "No se pudieron cerrar las sesiones anteriores.");
    console.log(`Ingresa al panel con ${cuenta.email} y la contraseña nueva.`);
    return 0;
  }
}

cambiar()
  .catch((e) => {
    console.error(`\nNO SE COMPLETÓ: ${e.message}`);
    return 1;
  })
  .then((codigo) => {
    rl.close();
    process.exitCode = codigo;
  });
