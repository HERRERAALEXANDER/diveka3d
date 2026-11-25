"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ErrorBoundary } from "react-error-boundary";

/** Si una parte de la página falla, se reemplaza solo esa parte; el resto de la tienda sigue funcionando. */
export function Protegido({ nombre, respaldo, whatsapp, children }: { nombre: string; respaldo?: React.ReactNode; whatsapp?: string; children: React.ReactNode }) {
  const path = usePathname();
  return (
    <ErrorBoundary
      resetKeys={[path]}
      onError={(e) => console.error(`[${nombre}]`, e)}
      fallbackRender={({ resetErrorBoundary }) =>
        respaldo !== undefined ? (
          respaldo
        ) : (
          <div className="placa p-6 text-center sm:p-10" role="alert">
            <p className="font-display text-xl">No pudimos mostrar esta parte</p>
            <p className="mx-auto mt-2 max-w-md text-muted">El resto de la página funciona con normalidad. Puedes reintentar o escribirnos.</p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <button type="button" onClick={resetErrorBoundary} className="btn-gold">Reintentar</button>
              {whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" data-track="whatsapp_click" className="btn btn-wa">Escribir por WhatsApp</a>
              ) : (
                <Link href="/contacto" className="btn-outline">Contacto</Link>
              )}
            </div>
          </div>
        )
      }
    >
      {children}
    </ErrorBoundary>
  );
}
