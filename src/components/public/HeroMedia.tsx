"use client";
import { ImgSegura, SinFoto } from "@/components/Photo";
import { useEffect, useRef, useState } from "react";

/**
 * Medio principal de la portada.
 * - Si hay video del trabajo real: se reproduce en silencio y en bucle, con botón de pausa
 *   (y NO arranca solo si la persona pidió "reducir movimiento" en su equipo).
 * - Si no hay video: muestra la foto grande.
 */
export function HeroMedia({ videoUrl, posterUrl, posterSmUrl, alt }: { videoUrl: string | null; posterUrl: string | null; posterSmUrl?: string | null; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [videoFallo, setVideoFallo] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [videoUrl]);

  if (videoUrl && !videoFallo) {
    return (
      <div className="relative h-full w-full">
        <video
          ref={ref}
          src={videoUrl}
          poster={posterUrl ?? undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          className="h-full w-full object-cover"
          onError={() => setVideoFallo(true)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        />
        <button
          type="button"
          onClick={() => (playing ? ref.current?.pause() : ref.current?.play())}
          className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
          aria-label={playing ? "Pausar video" : "Reproducir video"}
        >
          {playing ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
      </div>
    );
  }
  if (!posterUrl) {
    return (
      <SinFoto texto="Foto o video pendiente" alt={alt} className="h-full w-full" />
    );
  }
  return (
    <ImgSegura
      respaldo={<SinFoto texto="Foto no disponible" alt={alt} className="h-full w-full" />}
      src={posterUrl}
      srcSet={posterSmUrl ? `${posterSmUrl} 640w, ${posterUrl} 1600w` : undefined}
      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 80vw, 560px"
      alt={alt}
      width={1600}
      height={1600}
      fetchPriority="high"
      decoding="async"
      className="h-full w-full object-cover"
    />
  );
}
