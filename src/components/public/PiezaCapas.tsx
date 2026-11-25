import { dibujar } from "@/lib/piezas";

/** Pieza decorativa dibujada capa por capa, como sale de la impresora. No representa un producto a la venta. */
export function PiezaCapas({ nombre, id, className = "" }: { nombre: string; id: string; className?: string }) {
  return (
    <svg viewBox="0 0 220 210" className={`pieza ${className}`} aria-hidden>
      <defs>
        <linearGradient id={`oro-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#4a340c" />
          <stop offset="0.28" stopColor="#b98a2c" />
          <stop offset="0.44" stopColor="#f3e5ab" />
          <stop offset="0.62" stopColor="#c99a34" />
          <stop offset="1" stopColor="#3a280a" />
        </linearGradient>
        <radialGradient id={`luz-${id}`}>
          <stop offset="0.35" stopColor="#d4af37" stopOpacity="0.26" />
          <stop offset="1" stopColor="#d4af37" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="110" cy="172" rx="100" ry="33" fill={`url(#luz-${id})`} />
      <ellipse cx="110" cy="172" rx="92" ry="30" fill="none" stroke="#d4af37" strokeOpacity="0.35" />
      <ellipse cx="110" cy="172" rx="80" ry="26" fill="none" stroke="#d4af37" strokeOpacity="0.16" />
      {dibujar(nombre).map((c, i) =>
        c.hueco ? (
          <path key={i} d={c.d} fill="#0b0a07" style={{ "--n": c.capa } as React.CSSProperties} />
        ) : (
          <path key={i} d={c.d} fill={`url(#oro-${id})`} stroke="#1a1204" strokeOpacity="0.6" strokeWidth="0.8" strokeLinejoin="round" style={{ "--n": c.capa } as React.CSSProperties} />
        ),
      )}
    </svg>
  );
}
