import type { Metadata } from "next";
import { PaginaLegal } from "@/components/public/PaginaLegal";
import { VERSION } from "@/lib/legal";

export const metadata: Metadata = { title: "Política de cookies", robots: { index: false } };

export default function CookiesPage() {
  return (
    <PaginaLegal titulo="Política de cookies" version={VERSION.cookies} actual="/cookies">
      <h2>En resumen</h2>
      <p>Esta tienda no usa cookies de publicidad, de análisis ni de seguimiento. Por eso no te mostramos un aviso para aceptarlas. Si algún día las usamos, te pediremos permiso antes de instalarlas y podrás rechazarlas con la misma facilidad.</p>

      <h2>Qué se guarda en tu equipo</h2>
      <ul>
        <li><strong>Mi selección</strong> (almacenamiento del navegador, <span className="dato">diveka:seleccion</span>): guarda los trabajos que tú marcas para cotizar. Solo se crea si usas esa función, no sale de tu equipo hasta que envías la solicitud y la borras con el botón “Vaciar”.</li>
        <li><strong>Sesión del panel</strong> (cookies técnicas de Supabase o <span className="dato">diveka_admin</span>): solo para el administrador, nunca para visitantes.</li>
        <li><strong>Seguridad de nuestro proveedor</strong> (<span className="dato">__cf_bm</span>, de Supabase y Cloudflare): al pedir una imagen, su servidor puede intentar crear esta cookie técnica de unos 30 minutos para distinguir personas de robots. No la usamos para seguirte.</li>
      </ul>

      <h2>Estadísticas sin cookies</h2>
      <p>Contamos cuántas veces se abre cada página y cuántos clics reciben los botones de WhatsApp y redes. Son totales por día, sin identificarte. Tu dirección IP se usa un momento en la memoria del servidor para frenar abusos y no se guarda con esas estadísticas.</p>

      <h2>Enlaces a otras páginas</h2>
      <p>WhatsApp, Instagram y TikTok se abren solo si haces clic. Allí rigen sus propias políticas.</p>

      <h2>Cómo borrar o bloquear</h2>
      <p>En tu navegador abre Configuración, luego Privacidad, y borra o bloquea cookies y datos de sitios. La tienda seguirá funcionando; solo perderás “Mi selección”.</p>
    </PaginaLegal>
  );
}
