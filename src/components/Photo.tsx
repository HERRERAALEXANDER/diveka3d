"use client";
import { useState, type ComponentProps, type ReactNode } from "react";

/** Imagen que, si no carga, deja su lugar a un respaldo en vez del ícono roto del navegador. */
export function ImgSegura({ respaldo, src, alt, ...props }: ComponentProps<"img"> & { respaldo: ReactNode }) {
  const [fallida, setFallida] = useState<typeof src>(undefined);
  if (src && fallida === src) return respaldo;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={src}
      alt={alt}
      // El fallo puede ocurrir antes de que React esté listo: se revisa también al montar.
      ref={(el) => {
        if (el?.complete && el.naturalWidth === 0) setFallida(src);
      }}
      onError={() => setFallida(src)}
    />
  );
}

/** Espacio de foto en carbono y oro: "Foto pendiente" o "Foto no disponible". */
export function SinFoto({ texto, alt, className = "" }: { texto: string; alt: string; className?: string }) {
  return (
    <div className={`sin-foto ${className} flex flex-col items-center justify-center gap-3 bg-surface-2 text-center text-muted`} role="img" aria-label={alt ? `${texto}: ${alt}` : texto}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" className="text-gold" aria-hidden>
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
      </svg>
      <span className="text-sm">{texto}</span>
    </div>
  );
}

/** Foto optimizada (ya reducida al subirla) o un espacio marcado "Foto pendiente". */
export function Photo({
  src,
  alt,
  className = "",
  ratio = "aspect-square",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  ratio?: string;
  eager?: boolean;
}) {
  if (!src) return <SinFoto texto="Foto pendiente" alt={alt} className={`${ratio} ${className}`} />;
  return (
    <ImgSegura
      src={src}
      alt={alt}
      width={640}
      height={640}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      className={`${ratio} ${className} w-full bg-surface-2 object-cover`}
      respaldo={<SinFoto texto="Foto no disponible" alt={alt} className={`${ratio} ${className} w-full`} />}
    />
  );
}
