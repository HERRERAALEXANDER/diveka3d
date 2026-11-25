"use client";
import { useEffect, useRef, useState } from "react";
import { PrintScene } from "./PrintScene";
import { CAPAS, createPrinter, type Printer } from "@/lib/client/printer3d";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Portada interactiva: impresora 3D dibujada en tiempo real (WebGL2, sin librerías).
 * Se puede girar arrastrando o con las flechas, y recorrer las capas con la barra vertical.
 * Si el equipo no soporta WebGL2, se muestra la ilustración fija.
 */
export function PrinterStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const layer = useRef<HTMLSpanElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const avance = useRef<HTMLSpanElement>(null);
  const printer = useRef<Printer | null>(null);
  const [mode, setMode] = useState<"3d" | "fija">("3d");
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const p = createPrinter(el, {
      reduced,
      onLayer: (n) => {
        if (bar.current) bar.current.value = String(n);
        if (layer.current) layer.current.textContent = pad(n);
        if (avance.current) avance.current.style.transform = `scaleX(${n / CAPAS})`;
        if (percent.current) percent.current.textContent = String(Math.round((n / CAPAS) * 100));
        setDone(n >= CAPAS);
      },
      onPlaying: setPlaying,
      onYaw: (deg) => el.setAttribute("aria-valuenow", String(deg)),
      onFail: () => setMode("fija"),
    });
    if (!p) {
      queueMicrotask(() => setMode("fija"));
      return;
    }
    printer.current = p;
    return () => {
      printer.current = null;
      p.destroy();
    };
  }, []);

  if (mode === "fija") return <PrintScene />;

  return (
    <div className="escenario">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="slider"
        aria-label="Impresora 3D formando un florero dorado. Usa las flechas para girarla"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={0}
        onKeyDown={(e) => {
          const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!d) return;
          e.preventDefault();
          printer.current?.turn(d * 0.2);
        }}
      />
      <span className="escuadra" aria-hidden />
      <div className="escenario-datos">
        <span>Capa <b><span ref={layer}>24</span>/{CAPAS}</b></span>
        <span>Avance <b><span ref={percent}>33</span>&nbsp;%</b></span>
        <span className="avance" aria-hidden><span ref={avance} /></span>
      </div>
      <input
        ref={bar}
        type="range"
        min={1}
        max={CAPAS}
        defaultValue={24}
        className="barra-z"
        aria-label="Ver la pieza capa por capa"
        onInput={(e) => printer.current?.seek(Number(e.currentTarget.value))}
      />
      <div className="escenario-pie">
        <button type="button" onClick={() => (done ? printer.current?.restart() : printer.current?.toggle())}>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            {done ? <path d="M12 5V1L6 6l6 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7Z" /> : playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}
          </svg>
          {done ? "Imprimir otra vez" : playing ? "Pausar" : "Continuar"}
        </button>
        <span className="pista">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-gold" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 12c0-2.5 4-4.5 9-4.5s9 2 9 4.5-4 4.5-9 4.5M15 13.5l-3 3 3 3" /></svg>
          Arrastra para girar
        </span>
      </div>
    </div>
  );
}
