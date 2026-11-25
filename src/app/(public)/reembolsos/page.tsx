import type { Metadata } from "next";
import { PaginaLegal } from "@/components/public/PaginaLegal";
import { VERSION } from "@/lib/legal";
import { displayPhone } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";

export const metadata: Metadata = { title: "Política de reembolsos", robots: { index: false } };

/** Se aplica el plazo más favorable al consumidor (15 días hábiles): las copias antiguas del art. 45 decían 3 días. */
export default async function RefundsPage() {
  const { settings } = await getPublicContext();
  return (
    <PaginaLegal titulo="Política de reembolsos" version={VERSION.reembolsos} actual="/reembolsos">
      <h2>Antes de imprimir</h2>
      <p>Cotizar es gratis. Si cancelas un pedido aprobado <strong>antes de que empecemos a imprimirlo</strong>, te devolvemos todo lo que hayas pagado.</p>

      <h2>Productos del catálogo</h2>
      <p>Puedes devolver o cambiar el producto dentro de los <strong>15 días hábiles</strong> siguientes a recibirlo, sin explicar el motivo, si está en el mismo estado en que lo recibiste (art. 45 de la Ley Orgánica de Defensa del Consumidor).</p>

      <h2>Piezas personalizadas</h2>
      <p>La ley permite la devolución cuando la naturaleza del bien lo hace posible. Una pieza hecha con tu nombre, tus medidas o tu diseño no puede venderse a otra persona, así que, <strong>una vez impresa, no hay reembolso por cambio de opinión</strong>: debes recoger el pedido y pagar el saldo pendiente. Te lo recordaremos antes de que apruebes la propuesta.</p>

      <h2>Si la pieza llega mal</h2>
      <p>Esto vale para <strong>todas</strong> las piezas, también las personalizadas. Si tiene defectos, no sirve para lo acordado, llega rota o no coincide con lo que aprobaste, puedes pedir:</p>
      <ul>
        <li>la reparación gratuita o, si no es posible, la reposición; o</li>
        <li>la devolución de lo pagado; o</li>
        <li>una rebaja del precio, si hay defectos ocultos (arts. 20 y 71).</li>
      </ul>
      <p>Lo resolvemos en un máximo de <strong>30 días</strong>.</p>

      <h2>Cómo pedirlo</h2>
      <ol>
        <li>Escríbenos por WhatsApp al {displayPhone(settings.whatsapp_number)} con tu código de solicitud o pedido.</li>
        <li>Cuéntanos qué pasó. Si hay un defecto, una foto ayuda a resolver más rápido.</li>
        <li>Acordamos contigo la entrega de la pieza y la solución.</li>
      </ol>

      <h2>Cómo devolvemos el dinero</h2>
      <p>Por el mismo medio con el que pagaste, o por otro que aceptes, en un máximo de 30 días desde que confirmamos la devolución. No te obligamos a aceptar notas de crédito, vales ni otros productos en lugar del dinero.</p>

      <h2>Tus derechos</h2>
      <p>Esta política no limita los derechos que te da la ley. Si no llegamos a un acuerdo, puedes acudir a la Defensoría del Pueblo.</p>
    </PaginaLegal>
  );
}
