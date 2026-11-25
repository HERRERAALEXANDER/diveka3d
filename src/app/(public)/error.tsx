"use client";
import { PantallaError } from "@/components/public/PantallaError";

/** Error dentro de la tienda: el menú, el pie y el botón de WhatsApp siguen visibles. */
export default function PublicError(props: { error: unknown; retry: () => void }) {
  return <PantallaError {...props} />;
}
