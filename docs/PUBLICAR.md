# Lista para publicar de forma segura y gratuita

**Nada de esto se ha hecho todavía. No se publica sin la autorización del propietario.**

## Antes de publicar
- [ ] Supabase conectado y probado (ver `SUPABASE.md`): ingresar al panel, crear un producto, enviar una cotización de prueba.
- [ ] Logo oficial subido en Panel → Configuración.
- [ ] Productos y trabajos REALES cargados con fotos reales.
- [ ] Datos de ejemplo borrados (Panel → Configuración → Datos de ejemplo).
- [ ] Enlace de TikTok confirmado y cargado (o dejado vacío).
- [ ] Política de privacidad revisada: completar todo lo que está entre [CORCHETES], idealmente con un profesional (Ley Orgánica de Protección de Datos Personales del Ecuador).
- [ ] `npm run check` y `npm run secrets:scan` sin errores.

## Decisión del propietario (23-11-2026)
Empezar GRATIS en **Netlify (plan Free)** y, si hay acogida, pasar a **Vercel Pro (USD 20/mes)**.
- **Vercel Hobby NO se puede usar**: sus términos dicen "You shall only use the Services under a Hobby plan for your personal or non-commercial use."
- **Netlify Free**: USD 0 con 300 créditos al mes. Cada publicación cuesta 15 créditos, 1 GB de tráfico 20 créditos, 10 000 visitas 2 créditos. Si se acaban, la web se pausa hasta el mes siguiente → publicar pocas veces y revisar el consumo.
- Al registrarse en Netlify, confirmar en su contrato que el plan Free permite uso comercial.

## (Referencia) Vercel
- Gratuito para proyectos personales y pequeños. Revisar sus condiciones de uso comercial antes de publicar.
- Las variables de `.env.local` se copian en Vercel → Project → Settings → Environment Variables. **Nunca se sube el archivo `.env.local`.**
- `NEXT_PUBLIC_SITE_URL` = la dirección final de la web.
- Límite de Vercel: cada envío de formulario hasta ~4,5 MB. Ya está resuelto: las fotos se reducen en el celular antes de enviarse.
- El límite de intentos (contraseña, formularios) funciona por servidor; en Vercel es una protección razonable, no absoluta.

## Al publicar
- [ ] `SITE_INDEXING=true` **solo cuando el propietario autorice** que Google muestre la web. Mientras sea `false`, la web pide no ser indexada.
- [ ] Dominio propio: opcional y de pago. No se compra sin autorización; Vercel da una dirección gratuita `*.vercel.app`.
- [ ] Probar desde el celular: formulario, botón de WhatsApp y panel.

## Estado al 25-11-2026 (preparado, SIN publicar)
- Empaquetado de Netlify probado en la computadora (`netlify build --offline`): correcto con `src/middleware.ts`; falla con `proxy.ts` (fallo abierto de Netlify, issue 3575). No volver a `proxy.ts` hasta que lo corrijan.
- Corregido: el paquete del servidor incluía `.data` y `docs`; ahora no (`outputFileTracingExcludes`).
- Corregido: cada página del panel verifica al administrador (`tests/panel.test.ts`).
- NO publicar compilando desde Windows: la librería de fotos (sharp) quedaría para Windows. Publicar conectando un repositorio PRIVADO para que compile Netlify.
- Variables a copiar en Netlify (valores desde `.env.local`): DATA_BACKEND, NEXT_PUBLIC_SITE_URL (la dirección final), SITE_INDEXING=false, SESSION_SECRET, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, QUOTE_NOTIFY_WHATSAPP, TELEGRAM_BOT_TOKEN (el NUEVO), TELEGRAM_CHAT_ID.
- En Supabase → Authentication → URL Configuration: poner la dirección final.

### Bloqueos antes de abrir al público
1. Datos legales: HECHO (sin cédula, por decisión del dueño). 2. Migración 000007. 3. Cerrar registros nuevos en Supabase. 4. Revocar el token de Telegram expuesto. 5. Borrar cotizaciones de prueba. 6. Foto del Porta Medallas con derechos confirmados. 7. Precio final: $15.00 para todos, impuestos incluidos, con o sin factura (decisión del 25-11-2026).
