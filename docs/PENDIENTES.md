# Pendientes (lista precisa)

## Lo que necesita el propietario
1. ~~Cuenta de Supabase~~ ✅ hecho el 22-11-2026 (proyecto `diveka`, plan Free).
2. ~~Logo original~~ ✅ subido el 22-11-2026 (PNG, se usa sin cambios).
3. **Fotos reales** de productos y trabajos, con nombre, si es *producto disponible* o *trabajo realizado*, y una descripción verdadera.
4. **Enlace exacto de TikTok** de @diveka3d.
5. **Decidir** qué productos se ofrecen y cuáles son solo ejemplos de portafolio.
6. Datos para la **política de privacidad** (responsable, plazo de conservación, procedimiento de derechos).
7. Precios: solo si se quieren mostrar; si no, la web dice "Precio a cotizar".

## Lo técnico que falta
- ✅ **Supabase conectado y verificado** (22-11-2026): tablas, permisos, RLS, cajón privado de fotos, cotización real con foto e ingreso del administrador.
- Borrar las cotizaciones de prueba COT-NX7756 y COT-8UUJFV antes de publicar.
- Avisos de cotización: hoy el cliente los envía con un toque a QUOTE_NOTIFY_WHATSAPP (0988781088, en .env.local). Aviso 100 % automático: requiere WhatsApp Business API (pago) o una alternativa gratuita (Telegram o correo) — pendiente de decisión.
- **Correr en Supabase** (SQL Editor) las migraciones `20261122000003_video_portada.sql` y `20261122000004_studio_disenos.sql` (video de portada, envíos y biblioteca de Studio 2.0).
- Confirmar en Configuración si el texto "Realizamos envíos a Quito y a todo el Ecuador" es correcto (hasta entonces no aparece en publicidades).
- Publicación en Internet (ver `PUBLICAR.md`).
- Analítica externa (Google Analytics u otra): no se agregó; el panel ya cuenta visitas y clics sin cookies.
- Ampliaciones previstas en la estructura, no incluidas en esta versión: más usuarios con permisos limitados (rol `staff`), pagos en línea, facturación electrónica, inventario.

## Rediseño premium (23-11-2026)
- Hecho: eslogan «Tus ideas, toman forma»; paleta #111216 / #25272B / #D8AE60 / #F5F2E9; secciones claras y oscuras alternadas; portada nueva; categorías visuales; portafolio con "Quiero algo parecido" y "Mi selección" (varios trabajos en una sola solicitud); galería ampliable; seguimiento privado de pedidos (`/seguimiento/<id>/<firma>`, sin cambios en la base de datos); indicadores de ventas en el panel; ícono de pestaña.
- Studio (publicidades) se quitó el 25-11-2026. Quedan los 5 enlaces externos y, en Supabase, sus tablas con los datos.
- Revisar enlaces de la web: `node scripts/revisar-enlaces.mjs`.
- Respaldo previo: `Desktop/DIVEKA-RESPALDOS/diveka-antes-rediseno-*.tar.gz`.
- PENDIENTE: subir trabajos realizados con fotos reales (el portafolio está vacío); asignar categoría y foto a los productos para que las categorías muestren foto; archivos 3D (STL/3MF) en cotizaciones y videos en trabajos (requieren cambiar el almacenamiento); testimonios reales (cuando existan y estén autorizados); estados "Enviado" separado (hoy "Listo para entregar" cubre ese paso).
- SQL opcional `20261123000005_eslogan.sql` (la web ya muestra el eslogan nuevo aunque no se corra).
