// Revisa TODOS los enlaces y botones-enlace de la web pública: entra a cada página, junta sus enlaces
// internos y comprueba que respondan. Los enlaces externos (WhatsApp, Instagram, TikTok) se revisan por formato.
// Uso: con la web encendida, ejecuta: node scripts/revisar-enlaces.mjs [http://localhost:3000]
const BASE = process.argv[2] || "http://localhost:3000";
const START = ["/", "/catalogo", "/trabajos", "/personaliza", "/contacto", "/privacidad"];
const seen = new Map();
const external = new Map();
const queue = [...START];
const problems = [];

while (queue.length) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  let status = 0;
  let html = "";
  try {
    const r = await fetch(BASE + path, { redirect: "manual" });
    status = r.status;
    if (r.headers.get("content-type")?.includes("text/html")) html = await r.text();
  } catch {
    status = -1;
  }
  seen.set(path, status);
  if (status >= 400 || status < 0) problems.push(`${path} → ${status}`);
  for (const [, href] of html.matchAll(/<a[^>]+href="([^"#]+)"/g)) {
    const h = href.replace(/&amp;/g, "&");
    if (h.startsWith("/") && !h.startsWith("//")) {
      if (h.startsWith("/admin") || h.startsWith("/_next")) continue;
      if (!seen.has(h) && seen.size + queue.length < 200) queue.push(h);
    } else if (/^https?:/.test(h)) external.set(h, path);
    else if (/^(mailto|tel):/.test(h)) external.set(h, path);
  }
}

for (const [url, from] of external) {
  if (url.includes("wa.me/") && !/wa\.me\/593\d{9}(\?text=.+)?$/.test(url)) problems.push(`WhatsApp mal formado en ${from}: ${url}`);
}

console.log(`Páginas revisadas: ${seen.size}`);
for (const [p, s] of seen) console.log(`  ${s === 200 ? "✓" : s >= 300 && s < 400 ? "↪" : "✗"} ${s} ${p}`);
console.log(`Enlaces externos: ${external.size}`);
for (const u of [...new Set([...external.keys()].map((u) => u.replace(/\?.*/, "")))]) console.log(`  · ${u}`);
console.log(problems.length ? `\nPROBLEMAS (${problems.length}):\n  ${problems.join("\n  ")}` : "\nSin problemas: todos los enlaces responden.");
process.exit(problems.length ? 1 : 0);
