"use client";
import { useEffect } from "react";

/** Aviso de error en carbono y oro. Nunca muestra detalles técnicos al visitante. */
export function PantallaError({ error, retry, alto = "min-h-[70dvh]" }: { error: unknown; retry: () => void; alto?: string }) {
  useEffect(() => console.error("[página]", error), [error]);
  const digest = (error as { digest?: string } | null)?.digest;
  return (
    <div className={`container-page flex ${alto} flex-col items-center justify-center py-16 text-center`} role="alert">
      <p className="sello text-xs">Algo salió mal</p>
      <h1 className="font-display mt-4 text-3xl sm:text-5xl">No pudimos cargar esta página</h1>
      <p className="mt-3 max-w-md text-muted">Inténtalo de nuevo en unos segundos. Si el problema sigue, escríbenos por WhatsApp.</p>
      {digest && <p className="dato mt-2 text-xs text-muted">Código de referencia: {digest}</p>}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={retry} className="btn-gold">Reintentar</button>
        {/* Carga completa a propósito: tras un error conviene empezar de cero. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn-outline">Ir al inicio</a>
      </div>
    </div>
  );
}
