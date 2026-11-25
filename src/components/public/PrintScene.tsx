/**
 * Ilustración decorativa de la portada: una impresora 3D que forma una pieza hexagonal torcida capa por capa.
 * Se usa mientras no haya video ni fotos de trabajos. No representa un producto a la venta.
 */
const N = 40;
const STEP = 6.5;
const BASE_Y = 452;
const CX = 260;
const POINTS = 72;

const LAYERS = Array.from({ length: N }, (_, i) => {
  const t = i / (N - 1);
  const radius = 102 - 24 * Math.sin(t * Math.PI) - 26 * t;
  const y = BASE_Y - i * STEP;
  const pts = Array.from({ length: POINTS }, (_, k) => {
    const a = (k / POINTS) * Math.PI * 2;
    // Hexágono con esquinas suaves que gira un poco en cada capa.
    const h = ((a + i * 0.035) % (Math.PI / 3)) - Math.PI / 6;
    const r = radius * (0.35 + 0.62 / Math.cos(h));
    return `${Math.round(CX + r * Math.cos(a))} ${(y + 0.27 * r * Math.sin(a)).toFixed(1)}`;
  });
  return { d: `M${pts.join("L")}Z`, y, radius };
});
const top = LAYERS[N - 1];

export function PrintScene() {
  return (
    <svg viewBox="0 0 520 560" className="escena h-auto w-full" role="img" aria-label="Ilustración de una impresora 3D formando una pieza capa por capa">
      <defs>
        <linearGradient id="pla" x1="0" x2="1">
          <stop offset="0" stopColor="#6b4a12" />
          <stop offset="0.3" stopColor="#c99a34" />
          <stop offset="0.45" stopColor="#f3e5ab" />
          <stop offset="0.7" stopColor="#b98a2c" />
          <stop offset="1" stopColor="#4a340c" />
        </linearGradient>
        <linearGradient id="acero" x1="0" x2="1">
          <stop offset="0" stopColor="#15171d" />
          <stop offset="0.5" stopColor="#4b4f59" />
          <stop offset="1" stopColor="#15171d" />
        </linearGradient>
        <radialGradient id="luz">
          <stop offset="0" stopColor="#d4af37" stopOpacity="0.3" />
          <stop offset="1" stopColor="#d4af37" stopOpacity="0" />
        </radialGradient>
        <pattern id="cuadros" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="matrix(1 0.18 -1 0.18 260 372)">
          <path d="M40 0H0V40" fill="none" stroke="#d4af37" strokeOpacity="0.32" />
        </pattern>
      </defs>

      <ellipse cx={CX} cy="310" rx="260" ry="250" fill="url(#luz)" />
      {/* Marco */}
      <rect x="54" y="30" width="412" height="20" rx="8" fill="url(#acero)" />
      <rect x="54" y="40" width="16" height="430" rx="6" fill="url(#acero)" />
      <rect x="450" y="40" width="16" height="430" rx="6" fill="url(#acero)" />
      {/* Cama */}
      <path d="M260 388 490 458 260 528 30 458Z" fill="#101218" stroke="#d4af37" strokeOpacity="0.7" strokeWidth="1.5" />
      <path d="M260 388 490 458 260 528 30 458Z" fill="url(#cuadros)" />
      <path d="M30 458v14l230 70 230-70v-14l-230 70Z" fill="#07080a" stroke="#d4af37" strokeOpacity="0.35" />
      <ellipse cx={CX} cy={BASE_Y + 6} rx="122" ry="33" fill="#000" opacity="0.45" />

      {LAYERS.map((l, i) => (
        <path key={i} d={l.d} fill="url(#pla)" stroke="#2a1c05" strokeOpacity="0.6" strokeWidth="0.9" className="capa-pla" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
      <ellipse cx={CX} cy={top.y} rx={top.radius * 0.78} ry={top.radius * 0.21} fill="#0f0b04" className="capa-pla" style={{ animationDelay: `${N * 90}ms` }} />

      {/* Puente y boquilla: suben junto con la pieza */}
      <g className="puente">
        <rect x="62" y={top.y - 62} width="396" height="13" rx="4" fill="url(#acero)" />
        <g className="cabezal">
          <rect x={CX - 30} y={top.y - 84} width="60" height="52" rx="8" fill="#181b22" stroke="#d4af37" strokeWidth="1.5" />
          <circle cx={CX} cy={top.y - 60} r="13" fill="#07080a" stroke="#d4af37" strokeWidth="2" />
          <path d={`M${CX - 15} ${top.y - 32}h30l-11 17v7h-8v-7Z`} fill="#d29a62" />
        </g>
      </g>
    </svg>
  );
}
