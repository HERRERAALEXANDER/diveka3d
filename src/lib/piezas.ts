/**
 * Formas de las categorías, dibujadas capa por capa. La forma se elige por las palabras del nombre, así que
 * las categorías nuevas del panel reciben su dibujo solas. Si ninguna palabra coincide, se usa una forma
 * abstracta fija para ese nombre.
 */
export const CAPAS = 30;
/** Cada capa aparece 28 ms después de la anterior (globals.css) y tarda 120 ms. */
export const DURACION_PIEZA = CAPAS * 28 + 120;

/** Un trozo de una capa: elipse o polígono, con su centro y su contorno. */
interface Trozo {
  x?: number;
  z?: number;
  rx: number;
  rz?: number;
  lados?: number;
  giro?: number;
  /** Deforma el contorno según el ángulo (dientes, gajos, pétalos). */
  borde?: (a: number) => number;
  hueco?: boolean;
  /** Esquinas rectas en vez de elipse (placas). */
  caja?: boolean;
}
type Forma = (t: number) => Trozo[];

const REDONDO = 36;
const CUADRADO = { lados: 4, giro: Math.PI / 4 };
const entre = (t: number, a: number, b: number) => t >= a && t <= b;

/** Pieza de torno: un solo contorno por capa. */
const torno = (radio: (t: number) => number, extra: Partial<Trozo> = {}): Forma => (t) => [{ rx: radio(t), lados: REDONDO, ...extra }];

/** Figura de pie: cada capa es el corte de una silueta (x de -1 a 1, y de 0 a 1). */
const silueta = (dentro: (x: number, y: number) => boolean, rz = 15, caja = true): Forma => (t) => {
  const trozos: Trozo[] = [];
  const N = 88;
  let desde: number | null = null;
  for (let i = 0; i <= N + 1; i++) {
    const x = -1.1 + (2.2 * i) / N;
    const si = i <= N && dentro(x, t);
    if (si && desde === null) desde = x;
    if (!si && desde !== null) {
      const hasta = x - 2.2 / N;
      trozos.push({ x: ((desde + hasta) / 2) * 70, rx: Math.max(1.5, ((hasta - desde) / 2) * 70), rz: caja ? rz : Math.min(rz, Math.max(6, (hasta - desde) * 45)), lados: 20, caja });
      desde = null;
    }
  }
  return trozos;
};
const circulo = (x: number, y: number, cx: number, cy: number, r: number) => (x - cx) ** 2 + ((y - cy) * 2) ** 2 <= r * r;

const FORMAS = {
  casa: torno((t) => (t < 0.52 ? 62 : t < 0.56 ? 74 : 74 * (1 - (t - 0.56) / 0.44)), CUADRADO),
  arbol: torno((t) => (t < 0.12 ? 13 : (1 - ((t - 0.12) / 0.88) * 0.72) * 74 * (1 - ((((t - 0.12) / 0.88) * 3) % 1) * 0.62) * (t > 0.97 ? 0.3 : 1))),
  portalapices: (t) => [{ rx: 58, lados: 6, giro: 0.26 }, ...(t >= 1 ? [{ rx: 49, lados: 6, giro: 0.26, hueco: true }] : [])],
  torre: torno((t) => (t < 0.3 ? 66 : t < 0.58 ? 50 : t < 0.82 ? 34 : t < 0.9 ? 20 : 5), CUADRADO),
  // Placa colgante con su argolla.
  llavero: silueta((x, y) => {
    if (y > 0.66) return circulo(x, y, 0, 0.83, 0.34) && !circulo(x, y, 0, 0.83, 0.19);
    return Math.abs(x) <= 0.62 - Math.max(0, 0.1 - y) * 2 - Math.max(0, y - 0.54) * 2.4;
  }),
  mascota: silueta((x, y) => circulo(x, y, 0, 0.17, 0.7) || circulo(x, y, 0, 0.54, 0.54) || (y > 0.62 && Math.abs(Math.abs(x) - 0.34) < (1.04 - y) * 0.6), 40, false),
  trofeo: (t) => {
    const r = t < 0.12 ? 46 : t < 0.2 ? 34 : t < 0.42 ? 9 + 30 * Math.max(0, (t - 0.34) / 0.08) ** 2 : 39 + 17 * ((t - 0.42) / 0.58);
    const asa = entre(t, 0.48, 0.92) ? 24 * Math.sqrt(1 - ((t - 0.7) / 0.22) ** 2) : 0;
    const cuerpo: Trozo[] = [{ rx: r, lados: REDONDO }];
    const asas: Trozo[] = asa > 2 ? [-1, 1].map((s) => ({ x: s * (r + asa * 0.75), rx: 5, rz: 6, lados: 12 })) : [];
    return [...asas, ...cuerpo, ...(t >= 1 ? [{ rx: 47, lados: REDONDO, hueco: true }] : [])];
  },
  pelota: torno((t) => 68 * Math.sqrt(Math.max(0.01, 1 - (2 * t - 1) ** 2)), { borde: (a) => 1 - 0.05 * Math.abs(Math.sin(a * 5)) ** 8 }),
  corazon: silueta((x, y) => {
    const [X, Y] = [x * 1.22, y * 2.32 - 1.06];
    return (X * X + Y * Y - 1) ** 3 - X * X * Y ** 3 <= 0;
  }, 22, false),
  calabaza: torno((t) => (t > 0.84 ? 9 : 72 * Math.sqrt(Math.max(0.05, 1 - ((t - 0.42) / 0.46) ** 2))), { borde: (a) => 0.9 + 0.1 * Math.abs(Math.cos(a * 4)) }),
  robot: (t) => {
    if (t < 0.26) return [-1, 1].map((s) => ({ x: s * 22, rx: 17, rz: 22, ...CUADRADO }));
    if (t < 0.64) return [...[-1, 1].map((s) => ({ x: s * 56, rx: 11, rz: 16, ...CUADRADO })), { rx: 54, rz: 40, ...CUADRADO }];
    if (t < 0.7) return [{ rx: 16, lados: REDONDO }];
    return [{ rx: t > 0.94 ? 5 : 46, rz: t > 0.94 ? 5 : 40, ...CUADRADO }];
  },
  soporte: silueta((x, y) => (y < 0.13 ? Math.abs(x) < 0.8 : (y < 0.34 && entre(x, -0.8, -0.6)) || Math.abs(x - (y * 0.75 - 0.18)) < 0.13), 36),
  engranaje: (t) => (t < 0.4 ? [{ rx: 72, lados: 96, giro: 0.1, borde: (a) => (Math.sin(a * 10) > 0 ? 1 : 0.8) }] : t < 0.72 ? [{ rx: 36, lados: REDONDO }] : t < 0.76 ? [{ rx: 22, lados: REDONDO, hueco: true }] : []),
  planta: (t) => (t < 0.42 ? [{ rx: 38 + 22 * t, lados: 8, giro: 0.2 }] : t < 0.46 ? [{ rx: 54, lados: 8, giro: 0.2 }] : [{ rx: 62 * Math.sin(Math.PI * (0.14 + ((t - 0.46) / 0.54) * 0.82)), lados: 72, borde: (a) => 0.62 + 0.38 * Math.abs(Math.cos(a * 3 + t * 5)) }]),
  taza: (t) => {
    const asa = entre(t, 0.2, 0.8) ? 26 * Math.sqrt(1 - ((t - 0.5) / 0.3) ** 2) : 0;
    return [...(asa > 2 ? [{ x: 50 + asa, rx: 6, rz: 8, lados: 12 }] : []), { rx: 52, lados: REDONDO }, ...(t >= 1 ? [{ rx: 44, lados: REDONDO, hueco: true }] : [])];
  },
  lampara: torno((t) => (t < 0.08 ? 42 : t < 0.46 ? 6 : 70 - 40 * ((t - 0.46) / 0.54)), { lados: 24 }),
  joya: (t) => (t < 0.66 ? silueta((x, y) => circulo(x, y, 0, 0.34, 0.66) && !circulo(x, y, 0, 0.34, 0.5), 10)(t) : [{ rx: t < 0.84 ? 10 + 150 * (t - 0.66) : 37 - 90 * (t - 0.84), lados: 8, giro: 0.2 }]),
  auto: silueta((x, y) => {
    const rueda = circulo(x, y, -0.55, 0.16, 0.26) || circulo(x, y, 0.55, 0.16, 0.26);
    if (y < 0.14) return rueda;
    if (y < 0.4) return entre(x, -1, 1.02);
    return y < 0.72 && x > -0.82 + (y - 0.4) * 0.5 && x < 0.5 - (y - 0.4) * 1.1;
  }, 40),
  peon: torno((t) => (t < 0.1 ? 48 : t < 0.18 ? 38 : t < 0.6 ? 34 - 46 * (t - 0.18) : t < 0.66 ? 30 : 30 * Math.sqrt(Math.max(0.04, 1 - ((t - 0.82) / 0.18) ** 2)))),
  lapiz: torno((t) => (t < 0.12 ? 26 : t < 0.18 ? 29 : t < 0.7 ? 27 : 27 * (1 - (t - 0.7) / 0.3)), { lados: 6, giro: 0.26 }),
  cruz: silueta((x, y) => Math.abs(x) < 0.2 || (entre(y, 0.56, 0.76) && Math.abs(x) < 0.62), 14),
  pastel: torno((t) => (t < 0.36 ? 70 : t < 0.66 ? 50 : t < 0.86 ? 30 : 4), { lados: 64, borde: (a) => 1 - 0.05 * Math.abs(Math.sin(a * 8)) }),
  monumento: (t) => (t < 0.12 ? [{ rx: 66, ...CUADRADO }] : t < 0.68 ? [{ rx: 48 - 22 * ((t - 0.12) / 0.56), ...CUADRADO }] : [{ rx: 34 * Math.sqrt(Math.max(0.03, 1 - ((t - 0.84) / 0.16) ** 2)), lados: REDONDO }]),
  regalo: (t) => (t < 0.62 ? [{ rx: 64, ...CUADRADO }] : t < 0.74 ? [{ rx: 70, ...CUADRADO }] : [-1, 1].map((s) => ({ x: s * 17, rx: 17 * Math.sqrt(Math.max(0.05, 1 - ((t - 0.86) / 0.13) ** 2)), rz: 9, lados: 18 }))),
  // Abstractas, para nombres que no se reconocen.
  gema: torno((t) => 12 + 62 * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.9)), { lados: 8, giro: 0.2 }),
  helice: (t) => [{ rx: 56 - 14 * t, lados: 4, giro: Math.PI / 4 + t * 1.7 }],
  florero: torno((t) => 34 + 26 * Math.sin(t * 5.1 + 0.5), { lados: 60, borde: (a) => 1 - 0.07 * Math.sin(a * 8) ** 2 }),
  estrella: (t) => [{ rx: 70 - 26 * t, lados: 80, giro: t * 0.7, borde: (a) => 0.72 + 0.28 * Math.abs(Math.cos(a * 2.5)) }],
  panal: (t) => [{ rx: 50 + 18 * Math.sin(t * Math.PI * 3), lados: 6, giro: t * 0.5 }],
} satisfies Record<string, Forma>;
export type NombreForma = keyof typeof FORMAS;

/** El orden importa: lo concreto antes que lo general ("decoración navideña" es un árbol). */
const PALABRAS: [RegExp, NombreForma][] = [
  [/navid|noel/, "arbol"],
  [/hallow|calabaz|terror/, "calabaza"],
  [/llaver/, "llavero"],
  [/mascot|perr|gat[oa]|animal|veterin/, "mascota"],
  [/medall|trofe|premi|reconoc|condecor|copa/, "trofeo"],
  [/deport|futbol|balon|pelota|gimnas/, "pelota"],
  [/amor|valent|pareja|boda|novi[oa]|aniversar|madre|mama\b|padre|papa\b|corazon/, "corazon"],
  [/cumple|fiesta|evento|pastel|celebr/, "pastel"],
  [/regal|detalle|sorpres|souvenir/, "regalo"],
  [/ecuad|tradic|cultur|quito|patri|turis/, "monumento"],
  [/relig|iglesia|cruz|virgen|santo|bautiz|comunion/, "cruz"],
  [/repuest|industr|mecan|herramient|engran|tecnic|maquina|prototip/, "engranaje"],
  [/auto|carro|vehic|moto|camion|transport/, "auto"],
  [/joy|anillo|aret|bisuter|accesor|moda|pulser|collar/, "joya"],
  [/lampar|ilumin|\bluz|luces|led/, "lampara"],
  [/macet|planta|jardin|flor/, "planta"],
  [/cocin|taza|vaso|bebid|cafe|restaur|hogar y cocina/, "taza"],
  [/tecnolog|celular|alexa|soport|gamer|videojueg|consola|electron|computad|audifon/, "soporte"],
  [/juguet|nin[oa]|infant|bebe|robot/, "robot"],
  [/figur|person|anime|colecc|miniat|ajedrez|juego/, "peon"],
  [/escol|colegi|estudi|educa|universi/, "lapiz"],
  [/escala|maquet|model|arquitect/, "torre"],
  [/oficin|escritor|papeler|organiz/, "portalapices"],
  [/hogar|casa|decor/, "casa"],
];
const ABSTRACTAS: NombreForma[] = ["gema", "helice", "florero", "estrella", "panal"];

export function formaDe(nombre: string): NombreForma {
  const n = nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const hallada = PALABRAS.find(([re]) => re.test(n));
  if (hallada) return hallada[1];
  return ABSTRACTAS[[...n].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7) % ABSTRACTAS.length];
}

const BASE = 168;
const PASO = 4.7;

/** Caminos SVG de cada capa, de abajo hacia arriba. */
export function dibujar(nombre: string): { d: string; capa: number; hueco: boolean }[] {
  const forma: Forma = FORMAS[formaDe(nombre)];
  return Array.from({ length: CAPAS }, (_, i) => {
    const y = BASE - i * PASO;
    const camino = (p: Trozo) => {
      const lados = p.lados ?? REDONDO;
      return (
        "M" +
        Array.from({ length: lados }, (_, k) => {
          const a = (k / lados) * Math.PI * 2 + (p.giro ?? 0);
          const b = p.borde?.(a) ?? 1;
          const [cos, sen] = [Math.cos(a), Math.sin(a)].map((v) => (p.caja ? Math.sign(v) * Math.abs(v) ** 0.3 : v));
          return `${(110 + (p.x ?? 0) + Math.max(2, p.rx) * b * cos).toFixed(1)} ${(y + ((p.z ?? 0) + Math.max(2, p.rz ?? p.rx) * b * sen) * 0.36).toFixed(1)}`;
        }).join("L") +
        "Z"
      );
    };
    const trozos = forma(i / (CAPAS - 1));
    const llenos = trozos.filter((p) => !p.hueco);
    return [
      { d: llenos.map(camino).join(""), capa: i, hueco: false },
      ...trozos.filter((p) => p.hueco).map((p) => ({ d: camino(p), capa: i + 1, hueco: true })),
    ].filter((c) => c.d);
  }).flat();
}
