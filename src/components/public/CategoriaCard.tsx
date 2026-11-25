"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ImgSegura } from "@/components/Photo";
import { DURACION_PIEZA } from "@/lib/piezas";

const ENTRE_FOTOS = 1900;

/**
 * Tarjeta de categoría: la pieza siempre está. Al pasar el ratón se imprime capa por capa y, solo si el ratón
 * sigue encima cuando termina, aparecen las fotos de sus productos en carrusel. Al salir vuelve la pieza.
 */
export function CategoriaCard({ href, fotos, pieza, children }: { href: string; fotos: string[]; pieza: React.ReactNode; children: React.ReactNode }) {
  const [cargar, setCargar] = useState(false);
  const [foto, setFoto] = useState<number | null>(null);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);

  const entrar = () => {
    if (!fotos.length) return;
    clearTimeout(reloj.current);
    setCargar(true); // se descargan mientras la pieza se imprime, no antes
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pasar = (i: number) => {
      setFoto(i);
      if (fotos.length > 1 && !quieto) reloj.current = setTimeout(() => pasar((i + 1) % fotos.length), ENTRE_FOTOS);
    };
    reloj.current = setTimeout(() => pasar(0), DURACION_PIEZA);
  };
  const salir = () => {
    clearTimeout(reloj.current);
    setFoto(null);
  };

  return (
    <Link
      href={href}
      className="cat placa lux lux-tilt group flex h-full flex-col"
      onPointerEnter={(e) => e.pointerType === "mouse" && entrar()}
      onPointerLeave={salir}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && entrar()}
      onBlur={salir}
    >
      <span className="relative block overflow-hidden rounded-t-[0.85rem]">
        {pieza}
        {cargar && (
          <span className="cat-fotos" aria-hidden>
            {fotos.map((src, i) => (
              <ImgSegura key={src} src={src} alt="" width={640} height={640} decoding="async" data-activa={foto === i || undefined} respaldo={null} />
            ))}
            {fotos.length > 1 && (
              <span className="cat-puntos" data-activa={foto !== null || undefined}>
                {fotos.map((src, i) => (
                  <i key={src} data-activa={foto === i || undefined} />
                ))}
              </span>
            )}
          </span>
        )}
      </span>
      {children}
    </Link>
  );
}
