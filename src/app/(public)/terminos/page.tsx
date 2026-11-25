import type { Metadata } from "next";
import Link from "next/link";
import { PaginaLegal } from "@/components/public/PaginaLegal";
import { RESPONSABLE, VERSION } from "@/lib/legal";
import { displayPhone } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";

export const metadata: Metadata = { title: "Términos y condiciones", robots: { index: false } };

export default async function TermsPage() {
  const { settings } = await getPublicContext();
  return (
    <PaginaLegal titulo="Términos y condiciones" version={VERSION.terminos} actual="/terminos">
      <h2>Quiénes somos</h2>
      <p>
        {settings.business_name}, a cargo de {RESPONSABLE.nombre}{RESPONSABLE.domicilio && `, con domicilio en ${RESPONSABLE.domicilio}`}. Contacto: WhatsApp {displayPhone(settings.whatsapp_number)}.
      </p>

      <h2>Qué puedes hacer en esta web</h2>
      <p>Ver productos y trabajos, y pedir una cotización. No se paga en esta web y no necesitas una cuenta. Para usarla basta un navegador actualizado con conexión a Internet.</p>

      <h2>Cotización y pedido</h2>
      <ul>
        <li>Enviar una solicitud no es una compra y no te obliga a nada.</li>
        <li>Te enviamos una propuesta con descripción, cantidad, precio final, forma de pago, plazo y entrega.</li>
        <li>El pedido existe solo cuando apruebas esa propuesta. Nada se fabrica antes.</li>
        <li>Puedes cancelar con reembolso antes de que empecemos a imprimir. Una pieza personalizada ya impresa debe recogerse y pagarse por completo, salvo que tenga defectos.</li>
        <li>No cambiamos el precio ni las condiciones de un pedido aprobado sin tu acuerdo.</li>
      </ul>

      <h2>Precios</h2>
      <p>Están en dólares de los Estados Unidos. El precio que confirmamos en la propuesta es el total a pagar, con los impuestos y recargos que correspondan, y recibirás el comprobante de venta que exige la ley.</p>

      <h2>Cómo son las piezas impresas en 3D</h2>
      <p>Se fabrican por capas, así que las líneas finas y pequeñas diferencias de tono son propias del proceso. Los dibujos, la impresora animada y las piezas de las categorías de esta web son ilustraciones y no productos a la venta. Salvo que lo indiquemos por escrito, las piezas no son para contacto con alimentos ni para usos de seguridad. Esto no reduce tus derechos si una pieza sale defectuosa.</p>

      <h2>Tus diseños, fotos y marcas</h2>
      <ul>
        <li>Lo que nos envías sigue siendo tuyo. Lo usamos solo para cotizar y fabricar tu pedido.</li>
        <li>Al enviarlo declaras que es tuyo o que tienes permiso para usarlo, incluidos logos, personajes y fotos de personas.</li>
        <li>Publicaremos fotos de tu pieza solo si nos das permiso.</li>
        <li>No fabricamos piezas ilegales, peligrosas o que infrinjan derechos de otros.</li>
      </ul>

      <h2>Contenido de esta web</h2>
      <p>Los textos, ilustraciones y fotos de DIVEKA no pueden copiarse con fines comerciales sin permiso. WhatsApp, Instagram y TikTok son marcas de sus dueños y aparecen solo para enlazar a nuestros perfiles.</p>

      <h2>Entrega, cambios y devoluciones</h2>
      <p>La entrega se acuerda por WhatsApp antes de aprobar el pedido. Los cambios, devoluciones y reembolsos siguen la <Link href="/reembolsos">Política de reembolsos</Link>.</p>

      <h2>Comunicaciones electrónicas</h2>
      <p>Al aceptar, consientes recibir la información de tu solicitud por medios electrónicos. Puedes pedir una copia impresa, actualizar tus datos o retirar este consentimiento escribiéndonos por WhatsApp, sin costo ni sanción. No enviamos publicidad periódica.</p>

      <h2>Edad</h2>
      <p>Los pedidos de menores de 18 años debe aprobarlos su representante legal.</p>

      <h2>Reclamos y ley aplicable</h2>
      <p>Escríbenos primero y buscaremos una solución. Se aplican las leyes del Ecuador. Nada de lo escrito aquí limita tus derechos de consumidor: puedes acudir a la Defensoría del Pueblo o a los jueces competentes.</p>

      <h2>Cambios</h2>
      <p>Si cambiamos estos términos, publicaremos la nueva versión con su fecha. A tu pedido se le aplica la versión que aceptaste, que queda registrada.</p>
    </PaginaLegal>
  );
}
