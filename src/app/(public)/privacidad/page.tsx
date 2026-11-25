import type { Metadata } from "next";
import Link from "next/link";
import { PaginaLegal } from "@/components/public/PaginaLegal";
import { RESPONSABLE, VERSION } from "@/lib/legal";
import { displayPhone } from "@/lib/links";
import { getPublicContext } from "@/lib/public-context";

export const metadata: Metadata = { title: "Política de privacidad", robots: { index: false } };

/** Sigue el orden del artículo 12 de la Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP). */
export default async function PrivacyPage() {
  const { settings } = await getPublicContext();
  const correo = RESPONSABLE.correo || settings.contact_email;
  return (
    <PaginaLegal titulo="Política de privacidad" version={VERSION.privacidad} actual="/privacidad">
      <h2>Quién responde por tus datos</h2>
      <p>
        {settings.business_name}. Responsable: {RESPONSABLE.nombre}. {RESPONSABLE.domicilio && `Domicilio: ${RESPONSABLE.domicilio}. `}
        Teléfono y WhatsApp: {displayPhone(settings.whatsapp_number)}.{correo && ` Correo: ${correo}.`}
      </p>

      <h2>Qué datos pedimos y por qué</h2>
      <p>Pedimos solo lo necesario para cotizar:</p>
      <ul>
        <li><strong>Nombre:</strong> para saber con quién hablamos.</li>
        <li><strong>Teléfono o WhatsApp y forma de contacto:</strong> para enviarte la cotización.</li>
        <li><strong>Tipo de producto y descripción:</strong> para calcular el precio.</li>
        <li><strong>Cantidad, fecha y fotos:</strong> son opcionales y ayudan a cotizar mejor. A las fotos les quitamos la ubicación y otros datos ocultos.</li>
        <li><strong>Constancia de aceptación:</strong> fecha y hora, versión y texto aceptado, página, navegador y una huella cifrada de tu conexión. No guardamos tu dirección IP en claro.</li>
      </ul>
      <p>No envíes datos sensibles (salud, religión, biometría) ni datos de otras personas sin su permiso.</p>

      <h2>Para qué los usamos y con qué base legal</h2>
      <ul>
        <li>Responder tu solicitud y preparar la cotización: tu consentimiento y las medidas previas al contrato que nos pides (art. 7, numerales 1 y 5 de la LOPDP).</li>
        <li>Fabricar, entregar y atender reclamos si apruebas el pedido: ejecución del contrato (art. 7, numeral 5).</li>
        <li>Cumplir obligaciones legales, por ejemplo tributarias: art. 7, numeral 2.</li>
      </ul>
      <p>No hacemos publicidad con tus datos, no los vendemos, no creamos perfiles y no tomamos decisiones automatizadas sobre ti.</p>

      <h2>Cómo los tratamos</h2>
      <p>Recogemos, guardamos, consultamos, usamos y eliminamos los datos en una base de datos llamada “Cotizaciones y pedidos DIVEKA”. Los datos nos los das tú directamente.</p>

      <h2>Quién más los recibe</h2>
      <ul>
        <li><strong>Netlify</strong> (Estados Unidos): aloja la página web y recibe la conexión de tu navegador.</li>
        <li><strong>Supabase</strong> (Estados Unidos, Oregón): guarda la base de datos y las fotos en un espacio privado.</li>
        <li><strong>Telegram:</strong> nos avisa de tu solicitud con tu nombre, teléfono, forma de contacto y los detalles del pedido. Las fotos no se envían por ahí.</li>
        <li><strong>WhatsApp (Meta):</strong> solo si decides escribirnos por esa aplicación.</li>
      </ul>
      <p>
        Estas empresas pueden tratar los datos fuera del Ecuador. Estados Unidos no figura entre los países que hemos podido confirmar con nivel adecuado de protección según la autoridad ecuatoriana, así que existe el riesgo de que sus leyes protejan tus datos de forma distinta. El envío es necesario para atender lo que nos pides (art. 60, numeral 4) y te lo informamos antes de que aceptes.
      </p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>Mientras dure la relación comercial y hasta 12 meses después, salvo que la ley obligue a más tiempo. La constancia de aceptación se conserva mientras pueda hacer falta para responder un reclamo.</p>

      <h2>Qué pasa si no los das o son incorrectos</h2>
      <p>Darlos es voluntario. Sin los datos obligatorios no podemos preparar la cotización. Si son incorrectos, quizá no podamos contactarte o el pedido salga mal.</p>

      <h2>Tus derechos</h2>
      <p>Puedes pedir gratis: acceso, rectificación y actualización, eliminación, oposición, anulación, suspensión o limitación del tratamiento, portabilidad y no ser objeto de decisiones automatizadas.</p>
      <p>
        También puedes <strong>retirar tu consentimiento</strong> en cualquier momento, sin explicar el motivo. Escríbenos por WhatsApp al {displayPhone(settings.whatsapp_number)}{correo && ` o a ${correo}`} con tu código de solicitud. Lo hecho antes del retiro sigue siendo válido.
      </p>
      <p>Procuramos responder en 3 días laborables y en ningún caso después de los 10 días laborables que fija la ley (art. 62). Si no quedas conforme, puedes reclamar ante la Superintendencia de Protección de Datos Personales: <a href="https://spdp.gob.ec" target="_blank" rel="noopener noreferrer">spdp.gob.ec</a>.</p>

      <h2>Menores de edad</h2>
      <p>Desde los 15 años puedes aceptar el uso de tus datos. Si tienes menos, la solicitud debe enviarla tu representante legal (art. 21).</p>

      <h2>Seguridad</h2>
      <p>Usamos conexión cifrada, acceso con clave solo para el administrador, espacio privado para tus fotos y límites contra envíos masivos. Si una falla pone en riesgo tus derechos, te avisaremos en un máximo de 3 días laborables y lo notificaremos a la autoridad (arts. 43 y 46).</p>

      <h2>Cookies y cambios</h2>
      <p>Lee la <Link href="/cookies">Política de cookies</Link>. Si cambiamos esta política, publicaremos la nueva versión con su fecha. No usaremos tus datos para algo nuevo sin pedirte permiso.</p>
    </PaginaLegal>
  );
}
