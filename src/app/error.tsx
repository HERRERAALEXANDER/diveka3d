"use client";
import { fuentesTienda } from "@/app/fonts";
import { PantallaError } from "@/components/public/PantallaError";

export default function ErrorPage(props: { error: unknown; retry: () => void }) {
  return (
    <div className={`tienda ${fuentesTienda}`}>
      <PantallaError {...props} alto="min-h-dvh" />
    </div>
  );
}
