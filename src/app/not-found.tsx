import Link from "next/link";
import { fuentesTienda } from "@/app/fonts";

export default function NotFound() {
  return (
    <div className={`tienda ${fuentesTienda}`}>
    <div className="container-page flex min-h-dvh flex-col items-center justify-center py-16 text-center">
      <p className="sello text-xs">Error 404</p>
      <h1 className="font-display mt-4 text-4xl sm:text-6xl">No encontramos esta página</h1>
      <p className="mt-3 max-w-md text-muted">Puede que el enlace esté mal escrito o que el contenido ya no esté publicado.</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="btn-gold">Ir al inicio</Link>
        <Link href="/catalogo" className="btn-outline">Ver catálogo</Link>
      </div>
    </div>
    </div>
  );
}
