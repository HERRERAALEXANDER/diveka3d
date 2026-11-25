"use client";
import "./globals.css";
import { fuentesTienda } from "@/app/fonts";
import { PantallaError } from "@/components/public/PantallaError";

/** Último respaldo: si falla incluso la estructura general del sitio. */
export default function GlobalError(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="es">
      <body>
        <title>DIVEKA Impresiones 3D</title>
        <div className={`tienda ${fuentesTienda}`}>
          <PantallaError {...props} alto="min-h-dvh" />
        </div>
      </body>
    </html>
  );
}
