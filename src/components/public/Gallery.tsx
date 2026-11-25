"use client";
import { ImgSegura, SinFoto } from "@/components/Photo";
import { Foto3D } from "./Foto3D";
/// <reference types="react/experimental" />
import { useCallback, useEffect, useRef, useState, ViewTransition } from "react";

type Img = { id: string; url_lg: string; url_sm: string; alt: string | null };

/**
 * Galería de fotos: foto grande + miniaturas, y VISOR A PANTALLA COMPLETA al tocar la foto
 * (flechas, teclado ← →, deslizar con el dedo y Esc para cerrar).
 */
export function Gallery({ images, title, transition }: { images: Img[]; title: string; transition?: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, go]);

  const current = images[i];
  if (!current) return null;
  const alt = (img: Img, k: number) => img.alt || `${title} — foto ${k + 1}`;

  return (
    <div>
      <Foto3D fuerza={4}>
      <button type="button" onClick={() => setOpen(true)} className="group relative block w-full cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-surface-2" aria-label="Ampliar foto">
        <ViewTransition name={transition ?? "foto-galeria"} share="morfo" default="none">
          <ImgSegura src={current.url_lg} alt={alt(current, i)} width={1600} height={1600} fetchPriority="high" className="aspect-square w-full object-contain" respaldo={<SinFoto texto="Foto no disponible" alt={title} className="aspect-square w-full" />} />
        </ViewTransition>
        <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-xs font-semibold text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
          Ampliar{n > 1 ? ` · ${i + 1}/${n}` : ""}
        </span>
      </button>
      </Foto3D>
      {n > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2" aria-label="Más fotos">
          {images.map((img, idx) => (
            <li key={img.id}>
              <button
                type="button"
                onClick={() => setI(idx)}
                aria-label={`Ver foto ${idx + 1} de ${n}`}
                aria-current={idx === i}
                className={`block overflow-hidden rounded-lg border-2 transition-opacity ${idx === i ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}
              >
                <ImgSegura src={img.url_sm} alt="" width={640} height={640} loading="lazy" className="aspect-square w-full object-cover" respaldo={<SinFoto texto="" alt="" className="aspect-square" />} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onClose={() => setOpen(false)}
          aria-label={`Fotos de ${title}`}
          className="visor m-0 flex h-dvh max-h-none w-screen max-w-none flex-col overscroll-contain bg-black/95 p-0"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50 && n > 1) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="flex items-center justify-between p-4 text-sm text-white/80">
            <span>{n > 1 ? `${i + 1} de ${n}` : title}</span>
            <button type="button" autoFocus onClick={() => setOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-xl text-white hover:bg-white/20" aria-label="Cerrar">✕</button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-6" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
            <ImgSegura key={current.id} src={current.url_lg} alt={alt(current, i)} className="visor-foto max-h-full max-w-full object-contain" respaldo={<SinFoto texto="Foto no disponible" alt={title} className="h-80 w-80 max-w-full" />} />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className="absolute left-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20" aria-label="Foto anterior">‹</button>
                <button type="button" onClick={() => go(1)} className="absolute right-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20" aria-label="Foto siguiente">›</button>
              </>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}
