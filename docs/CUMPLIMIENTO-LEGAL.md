# Cumplimiento legal (Ecuador) — revisado el 24-11-2026

Revisión técnica hecha sobre los textos de las leyes. No sustituye a un abogado.

## Qué exige la ley y cómo está

| Norma | Exige | Estado |
|---|---|---|
| LOPDP art. 8 | Consentimiento libre, específico, informado e inequívoco, y poder retirarlo | Hecho: dos casillas separadas sin marcar; retiro por WhatsApp |
| LOPDP art. 12 | Informar 17 puntos antes de recoger datos | Hecho, salvo domicilio legal y correo del responsable (los da el propietario) |
| LOPDP arts. 13 a 16 y 62 | Responder derechos: 15 días / 10 días hábiles | Informado. El propietario debe cumplirlo |
| LOPDP art. 21 | Menores de 15: autoriza su representante | Informado en formulario y política |
| LOPDP arts. 43 y 46 | Avisar fallas de seguridad: 5 días hábiles a la autoridad, 3 al titular | Informado. El propietario debe cumplirlo |
| LOPDP art. 34 | Contrato con quien guarda los datos (Supabase) | PENDIENTE: aceptar y archivar su contrato de tratamiento de datos (DPA) |
| LOPDP arts. 51 y 59, Res. SPDP-SPD-2026-0004-R | Registro Nacional y transferencias internacionales | PENDIENTE: consultar |
| Res. SPDP-SPD-2026-0005-R | Cálculo de "gran escala" (6 puntos o más) | DUDOSO: ver abajo |
| LODC art. 9 | Precio final con impuestos | PENDIENTE: confirmar que $15.00 por docena es el precio final |
| LODC art. 45 | Devolución | Hecho con el plazo más favorable (15 días hábiles) |
| LODC arts. 20 y 71 | Defectos: reparación, reposición o devolución en 30 días | Hecho |
| LODC art. 43 | Sin cláusulas abusivas | Revisado |
| Comercio Electrónico arts. 48 a 50 | Informar requisitos, copia en papel y retiro del consentimiento | Hecho en Términos |

## Art. 45: 3 días o 15 días
Las copias antiguas de la ley dicen 3 días. Dos publicaciones de 2026 dicen que el texto reformado da un término de 15 días (hábiles), vale para cualquier forma de compra y prohíbe imponer notas de crédito. No se encontró el texto oficial reformado, así que la web usa el plazo más favorable al cliente.

## "Gran escala": consultarlo
Con los parámetros de la resolución, un cálculo prudente da: titulares hasta 1.000 (1) + hasta 10 datos (0,5) + datos básicos (0,5) + frecuencia recurrente (1) + permanencia temporal (1) + alcance local (1) = **5**: no es gran escala. Pero con alcance nacional da **6**, y transfronterizo **7**, que sí lo serían (delegado y evaluación de impacto). El art. 11.2 dice que una operación pequeña normalmente no llega. Preguntar a la SPDP o a un abogado.

## Cookies
No hace falta pedir consentimiento: medido en navegador, 6 páginas, 0 cookies guardadas. Si se agrega Google Analytics, píxeles o videos incrustados, SÍ hará falta un aviso previo.

## Registro de aceptación
Tabla `consents` (migración 000007). Se ve en Panel → Cotizaciones → cada solicitud. Guarda fecha y hora, documento, versión, texto exacto, forma, página, navegador y huella de la conexión. No se edita ni se borra desde la web. Mientras no se corra la migración, queda anotado en Actividad.

## Cotización en PDF
Tabla `quote_documents` (migración 000008), una fila por versión. Una versión emitida no se puede editar (lo impide la base de datos); sí borrar, si alguien pide eliminar sus datos. Las condiciones salen de `CONDICIONES_COTIZACION` (src/lib/legal.ts): si cambian Términos o Reembolsos, cambiarlas también. No lleva cédula ni RUC del cliente y no es factura.

## Registro de tratamiento (borrador para la SPDP)
- Base: Cotizaciones y pedidos DIVEKA. Titulares: clientes y personas interesadas.
- Datos: nombre, teléfono, forma de contacto, producto, descripción, cantidad, fecha, fotos, constancia de aceptación.
- Finalidad: cotizar, fabricar, entregar y atender reclamos. Base legal: art. 7, numerales 1, 2 y 5.
- Encargados y destinatarios: Supabase (EE. UU.), Telegram, WhatsApp si el cliente escribe por ahí, y el hosting que se elija.
- Conservación: relación comercial + 12 meses. Seguridad: HTTPS, RLS, espacio privado, acceso con clave.
