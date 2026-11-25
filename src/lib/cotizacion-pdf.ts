import "server-only";
import { degrees, PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import { arte } from "@/lib/cotizacion-arte";
import { type EstadoDocumento, totales } from "@/lib/domain/cotizacion";
import type { BusinessSettings, QuoteDocument } from "@/lib/domain/types";
import { RESPONSABLE } from "@/lib/legal";
import { displayPhone, formatMoney } from "@/lib/links";

const W = 595.28; // A4 en puntos
const H = 841.89;
const M = 48;
const PIE = 60;
const hex = (h: string) => rgb(...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]));
type Color = ReturnType<typeof rgb>;
// Los mismos tonos de la web, sobre papel marfil para que se lea e imprima bien.
const C = {
  carbon: hex("#0a0b0e"),
  gold: hex("#d4af37"),
  bronze: hex("#8a6420"),
  goldInk: hex("#755609"),
  onGold: hex("#140d02"),
  soft: hex("#f3e5ab"),
  onCarbon: hex("#b8b8b0"),
  ivory: hex("#fdfbf5"),
  sand: hex("#f3ecd9"),
  line: hex("#ddd3b8"),
  text: hex("#1b1a17"),
  muted: hex("#57534a"),
  white: hex("#ffffff"),
  red: hex("#a32020"),
};

const SELLO: Record<EstadoDocumento, string | null> = {
  vigente: null,
  borrador: "BORRADOR: aún no es una cotización válida",
  reemplazada: "REEMPLAZADA: existe una versión más reciente",
  vencida: "VENCIDA: pide una cotización actualizada",
  anulada: "SIN EFECTO: esta cotización fue cancelada",
};

const fecha = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00-05:00` : iso).toLocaleDateString("es-EC", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Guayaquil" });

/** Las fuentes del PDF no tienen emojis ni otros alfabetos: se quitan en vez de romper el documento. */
function limpiador(font: PDFFont) {
  const set = new Set(font.getCharacterSet());
  return (t: string) =>
    [...t.normalize("NFC").replace(/\r/g, "").replace(/[\t  ]/g, " ")]
      .map((ch) => (ch === "\n" || set.has(ch.codePointAt(0)!) ? ch : ch.normalize("NFD").replace(/[̀-ͯ]/g, "")))
      .filter((ch) => ch === "\n" || [...ch].every((x) => set.has(x.codePointAt(0)!)))
      .join("")
      .replace(/ {2,}/g, " ")
      .replace(/ ([,.;:])/g, "$1");
}

function partir(text: string, font: PDFFont, size: number, max: number): string[] {
  const out: string[] = [];
  for (const parrafo of text.split("\n")) {
    let linea = "";
    for (let palabra of parrafo.split(/ +/)) {
      const junto = linea ? `${linea} ${palabra}` : palabra;
      if (font.widthOfTextAtSize(junto, size) <= max) {
        linea = junto;
        continue;
      }
      if (linea) out.push(linea);
      while (font.widthOfTextAtSize(palabra, size) > max) {
        let n = palabra.length - 1;
        while (n > 1 && font.widthOfTextAtSize(palabra.slice(0, n), size) > max) n--;
        out.push(palabra.slice(0, n));
        palabra = palabra.slice(n);
      }
      linea = palabra;
    }
    out.push(linea);
  }
  return out;
}

export interface PdfContext {
  settings: Pick<BusinessSettings, "business_name" | "whatsapp_number" | "contact_email">;
  logo: Buffer | null;
  siteUrl: string;
  estado: EstadoDocumento;
}

export async function cotizacionPdf(d: QuoteDocument, { settings, logo, siteUrl, estado }: PdfContext): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const limpio = limpiador(normal);
  // Todo va en mayúsculas (decisión del dueño), menos las condiciones, que se alargarían demasiado.
  const may = (t: string) => limpio(t.toLocaleUpperCase("es"));
  pdf.setTitle(limpio(`Cotización ${d.number}`), { showInWindowTitleBar: true });
  pdf.setAuthor(settings.business_name);
  pdf.setLanguage("es-EC");
  pdf.setCreationDate(new Date(d.issued_at ?? d.updated_at));

  const a = await arte(logo);
  const [cabeceraImg, pieImg, oro] = await Promise.all([pdf.embedJpg(a.cabecera), pdf.embedJpg(a.pie), pdf.embedJpg(a.oro)]);
  const logoImg = a.logo && (await pdf.embedPng(a.logo));
  const marca = a.marca && (await pdf.embedPng(a.marca));

  let page!: PDFPage;
  let y = 0;
  const txt = (t: string, x: number, yy: number, o: { size?: number; font?: PDFFont; color?: Color; right?: boolean; crudo?: boolean } = {}) => {
    const { size = 9, font = normal, color = C.text, right } = o;
    const s = o.crudo ? limpio(t) : may(t);
    page.drawText(s, { x: right ? x - font.widthOfTextAtSize(s, size) : x, y: yy, size, font, color });
  };
  /** Hoja marfil con el logo como marca de agua, siempre debajo del texto. */
  const hoja = () => {
    page = pdf.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: C.ivory });
    if (marca) {
      const k = 410 / marca.width;
      page.drawImage(marca, { x: (W - 410) / 2, y: 350 - (marca.height * k) / 2, width: 410, height: marca.height * k, opacity: 0.13 });
    } else {
      page.drawText("DIVEKA", { x: 120, y: 250, size: 110, font: bold, color: C.gold, opacity: 0.1, rotate: degrees(24) });
    }
  };
  const espacio = (alto: number) => {
    if (y - alto >= PIE) return false;
    hoja();
    page.drawRectangle({ x: 0, y: H - 22, width: W, height: 22, color: C.carbon });
    page.drawImage(oro, { x: 0, y: H - 24, width: W, height: 2 });
    y = H - 52;
    return true;
  };
  const parrafo = (t: string, x: number, max: number, o: { size?: number; font?: PDFFont; color?: Color; gap?: number; crudo?: boolean } = {}) => {
    const { size = 9, font = normal, gap = 4 } = o;
    for (const l of partir(o.crudo ? limpio(t) : may(t), font, size, max)) {
      espacio(size + gap);
      y -= size + gap;
      txt(l, x, y, o);
    }
  };

  // --- Cabecera
  hoja();
  page.drawImage(cabeceraImg, { x: 0, y: H - 108, width: W, height: 108 });
  page.drawImage(oro, { x: 0, y: H - 111, width: W, height: 3 });
  if (logoImg) {
    const k = Math.min(156 / logoImg.width, 80 / logoImg.height);
    page.drawImage(logoImg, { x: M, y: H - 54 - (logoImg.height * k) / 2, width: logoImg.width * k, height: logoImg.height * k });
  } else {
    txt("DIVEKA", M, H - 58, { size: 24, font: bold, color: C.white });
    txt("IMPRESIONES 3D", M, H - 74, { size: 9, color: C.soft });
  }
  txt("COTIZACIÓN", W - M, H - 55, { size: 24, font: bold, color: C.white, right: true });
  txt(d.number, W - M, H - 76, { size: 12, font: bold, color: C.soft, right: true });
  y = H - 111;

  const sello = SELLO[estado];
  if (sello) {
    page.drawRectangle({ x: 0, y: y - 24, width: W, height: 24, color: C.red });
    txt(sello, M, y - 16, { size: 10.5, font: bold, color: C.white });
    y -= 24;
  }

  // --- Cliente, empresa y fechas
  y -= 18;
  const ancho = (W - 2 * M - 24) / 3;
  const dentro = ancho - 24;
  const persona = (nombre: string, resto: (string | null)[]) => [
    ...partir(may(nombre), bold, 9.5, dentro).map((l) => ({ l, o: { font: bold, size: 9.5 } })),
    ...resto.filter((x) => x !== null).flatMap((x) => partir(may(x), normal, 8.2, dentro).map((l) => ({ l, o: { size: 8.2, color: C.muted } }))),
  ];
  const fechas: [string, string][] = [["Emitida", d.issued_at ? fecha(d.issued_at) : "sin emitir"], ["Válida hasta", fecha(d.valid_until)]];
  if (d.delivery_date) fechas.push(["Entrega", fecha(d.delivery_date)]);
  const para = persona(d.customer_name, [d.customer_phone && displayPhone(d.customer_phone), d.customer_email]);
  const de = persona(settings.business_name, [RESPONSABLE.nombre, "Quito - Ecuador", `WhatsApp ${displayPhone(settings.whatsapp_number)}`, settings.contact_email]);
  const alto = 34 + 13 * Math.max(para.length, de.length, fechas.length * 1.35);
  ["PARA", "DE", "FECHAS"].forEach((t, i) => {
    const x = M + i * (ancho + 12);
    page.drawRectangle({ x, y: y - alto, width: ancho, height: alto, color: C.white, opacity: 0.72, borderColor: C.line, borderWidth: 0.8 });
    page.drawImage(oro, { x, y: y - 2.5, width: ancho, height: 2.5 });
    txt(t, x + 12, y - 18, { size: 7.5, font: bold, color: C.goldInk });
    if (i < 2) [para, de][i].forEach(({ l, o }, j) => txt(l, x + 12, y - 33 - j * 13, o));
    else
      fechas.forEach(([e, v], j) => {
        txt(e, x + 12, y - 33 - j * 17.5, { size: 8.2, color: C.muted });
        txt(v, x + ancho - 12, y - 33 - j * 17.5, { size: 8.6, font: bold, right: true });
      });
  });
  y -= alto + 17;

  // --- Productos
  const xCant = W - M - 190;
  const xUnit = W - M - 96;
  const xTot = W - M - 12;
  const cabecera = () => {
    page.drawRectangle({ x: M, y: y - 24, width: W - 2 * M, height: 24, color: C.carbon });
    page.drawImage(oro, { x: M, y: y - 25.5, width: W - 2 * M, height: 1.5 });
    const o = { size: 8.5, font: bold, color: C.soft };
    txt("Descripción", M + 12, y - 15.5, o);
    txt("Cant.", xCant, y - 15.5, { ...o, right: true });
    txt("P. unitario", xUnit, y - 15.5, { ...o, right: true });
    txt("Importe", xTot, y - 15.5, { ...o, right: true });
    y -= 25.5;
  };
  espacio(64);
  cabecera();
  d.items.forEach((it, n) => {
    const lineas = partir(may(it.description), normal, 9, xCant - 46 - (M + 12));
    const h = lineas.length * 13.5 + 14;
    if (espacio(h)) cabecera();
    page.drawRectangle({ x: M, y: y - h, width: W - 2 * M, height: h, color: n % 2 ? C.white : C.sand, opacity: n % 2 ? 0.45 : 0.6 });
    lineas.forEach((l, i) => txt(l, M + 12, y - 17 - i * 13.5));
    txt(String(it.quantity), xCant, y - 17, { right: true });
    txt(formatMoney(it.unit_price)!, xUnit, y - 17, { right: true });
    txt(formatMoney(totales({ items: [it], discount: 0, shipping: 0, deposit: 0 }).total)!, xTot, y - 17, { font: bold, right: true });
    y -= h;
    page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.7, color: C.line });
  });

  // --- Totales
  const t = totales(d);
  const filas: [string, string][] = [];
  if (d.discount || d.shipping) filas.push(["Subtotal", formatMoney(t.subtotal)!]);
  if (d.discount) filas.push(["Descuento", `-${formatMoney(d.discount)}`]);
  if (d.shipping) filas.push(["Envío", formatMoney(d.shipping)!]);
  espacio(filas.length * 17 + 52 + (d.deposit ? 36 : 0) + 36);
  y -= 8;
  const xEt = W - M - 224;
  if (estado === "vigente" || estado === "borrador") {
    const w = xEt - M - 24;
    const lineas = partir(may(`Responde por WhatsApp al ${displayPhone(settings.whatsapp_number)}: "Apruebo la cotización ${d.number}".`), normal, 8.6, w - 30);
    const h = 34 + lineas.length * 13;
    page.drawRectangle({ x: M, y: y - 10 - h, width: w, height: h, color: C.white, opacity: 0.72, borderColor: C.line, borderWidth: 0.8 });
    page.drawRectangle({ x: M, y: y - 10 - h, width: 3, height: h, color: C.gold });
    txt("Para aprobarla", M + 16, y - 31, { font: bold });
    lineas.forEach((l, i) => txt(l, M + 16, y - 46 - i * 13, { size: 8.6 }));
  }
  for (const [e, v] of filas) {
    y -= 17;
    txt(e, xEt + 14, y, { color: C.muted });
    txt(v, xTot, y, { right: true });
  }
  y -= 10;
  page.drawRectangle({ x: xEt, y: y - 42, width: 224, height: 42, color: C.bronze });
  page.drawImage(oro, { x: xEt, y: y - 39, width: 224, height: 39 });
  txt("TOTAL A PAGAR", xEt + 14, y - 23.5, { size: 10, font: bold, color: C.onGold });
  txt(formatMoney(t.total)!, xTot, y - 26, { size: 19, font: bold, color: C.onGold, right: true });
  y -= 42;
  if (d.deposit) {
    for (const [e, v] of [["Anticipo", formatMoney(d.deposit)!], ["Saldo", formatMoney(t.saldo)!]]) {
      y -= 17;
      txt(e, xEt + 14, y, { color: C.muted });
      txt(v, xTot, y, { font: bold, right: true });
    }
  }
  y -= 15;
  txt("USD. Incluye los impuestos que correspondan.", xTot, y, { size: 7.2, color: C.muted, right: true });
  y -= 4;

  // --- Textos
  const seccion = (nombre: string, cuerpo: string | null, lista = false) => {
    if (!cuerpo) return;
    espacio(44);
    y -= 19;
    page.drawRectangle({ x: M, y: y - 1.5, width: 2.5, height: 9, color: C.gold });
    txt(nombre, M + 9, y, { size: 8, font: bold, color: C.goldInk });
    y -= 2;
    for (const l of lista ? cuerpo.split("\n").filter((x) => x.trim()) : [cuerpo]) {
      if (!lista) {
        parrafo(l, M + 9, W - 2 * M - 9);
        continue;
      }
      espacio(13);
      page.drawCircle({ x: M + 11, y: y - 8.8, size: 1.6, color: C.gold });
      parrafo(l.trim(), M + 19, W - 2 * M - 19, { size: 8.5, color: C.muted, gap: 3.1, crudo: true });
      y -= 1.5;
    }
  };
  seccion("Forma de pago", d.payment_terms);
  seccion("Entrega", d.delivery);
  seccion("Observaciones", d.notes);
  seccion("Condiciones", d.conditions, true);

  // --- Pie en todas las páginas
  const local = /localhost|127\.0\.0\.1/.test(siteUrl);
  const web = local ? "" : ` · ${siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  pdf.getPages().forEach((p, i, todas) => {
    page = p;
    p.drawImage(pieImg, { x: 0, y: 0, width: W, height: 48 });
    p.drawImage(oro, { x: 0, y: 48, width: W, height: 2 });
    txt(`${settings.business_name}${web}`, M, 27, { size: 8.5, font: bold, color: C.soft });
    txt("Este documento es una cotización, no una factura.", M, 14, { size: 7.5, color: C.onCarbon });
    txt(`${d.number} · Página ${i + 1} de ${todas.length}`, W - M, 27, { size: 8, color: C.onCarbon, right: true });
  });
  return pdf.save();
}
