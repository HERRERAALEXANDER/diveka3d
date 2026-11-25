import { ImgSegura } from "@/components/Photo";
import type { LogoBox } from "@/lib/logo-box";

/**
 * Logo OFICIAL de DIVEKA, sin modificaciones en el archivo.
 * Si el archivo trae mucho borde transparente, solo se muestra la zona del dibujo (para que se vea más grande),
 * y se agrega una luz suave DETRÁS para que destaque sobre el fondo oscuro.
 * Mientras no se suba, se muestra un espacio claramente marcado (se sube en Panel > Configuración).
 */
export function Logo({ url, box, size = "md" }: { url: string | null; box?: LogoBox | null; size?: "sm" | "md" | "lg" }) {
  const h = size === "lg" ? "h-28 sm:h-36" : size === "sm" ? "h-11" : "h-12 sm:h-16";
  const nombre = (
    <span className="text-lg leading-none font-semibold text-cream">
      DIVEKA <span className="block text-[10px] tracking-[0.25em] text-gold uppercase">Impresiones 3D</span>
    </span>
  );
  if (url) {
    // Se ilumina solo al mostrarlo: el archivo del logo no cambia.
    const glow = "brightness(1.75) saturate(0.9) drop-shadow(0 0 1px rgba(255,255,255,0.35))";
    if (box) {
      return (
        <span className={`${h} relative block overflow-visible`} style={{ aspectRatio: `${box.w} / ${box.h}` }} translate="no">
          <ImgSegura
            respaldo={<span className="flex h-full items-center">{nombre}</span>}
            src={url}
            alt="DIVEKA Impresiones 3D"
            width={box.fullW}
            height={box.fullH}
            className="absolute max-w-none"
            style={{
              width: `${(box.fullW / box.w) * 100}%`,
              left: `${(-box.left / box.w) * 100}%`,
              top: `${(-box.top / box.h) * 100}%`,
              filter: glow,
            }}
          />
        </span>
      );
    }
    return <ImgSegura respaldo={nombre} src={url} alt="DIVEKA Impresiones 3D" width={288} height={288} translate="no" className={`${h} w-auto object-contain`} style={{ filter: glow }} />;
  }
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`${h} flex aspect-square items-center justify-center rounded-lg border border-dashed border-gold/60 text-[9px] leading-tight font-semibold tracking-wide text-gold/80 uppercase`}
        title="Espacio para el logo oficial (súbelo en Panel > Configuración)"
      >
        Logo
      </span>
      {nombre}
    </span>
  );
}
