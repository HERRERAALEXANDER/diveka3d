"use client";
import { SinFoto } from "@/components/Photo";
import { useEffect, useRef, useState } from "react";

/** Video real del trabajo en la portada: en silencio, en bucle, con pausa, y sin arrancar solo si la persona pidió "reducir movimiento". */
export function HeroMedia({ videoUrl, alt }: { videoUrl: string; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [videoFallo, setVideoFallo] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [videoUrl]);

  if (!videoFallo) {
    return (
      <div className="relative h-full w-full">
        <video
          ref={ref}
          src={videoUrl}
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
  return <SinFoto texto="Video no disponible" alt={alt} className="h-full w-full" />;
}
