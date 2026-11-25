# Revisión de seguridad — 23 de noviembre de 2026

## Ataques probados contra la base de datos real (con la clave pública que cualquiera ve en el navegador)
| Intento | Resultado |
|---|---|
| Leer cotizaciones, clientes, pedidos, historial, actividad, perfiles, campañas, visitas | BLOQUEADO |
| Leer productos | Solo los publicados |
| Crear cotizaciones falsas directo en la base | BLOQUEADO |
| Cambiar productos o el WhatsApp del negocio | BLOQUEADO |
| Ver la lista de fotos privadas de clientes | Nada visible |
| Subir archivos al almacenamiento público | BLOQUEADO |

## Revisión del código
- Todas las acciones del panel (31) exigen administrador; solo el formulario público y el ingreso están abiertos (correcto).
- Rutas privadas (`/api/admin/*`, `/admin/*`): piden sesión. Seguimiento de pedidos: firma secreta; un enlace inventado da 404.
- Textos escritos por clientes: se muestran escapados (sin riesgo de inyectar código). Avisos de Telegram: escapados.

## Corregido en esta revisión
1. **Next.js 16.1.6 con fallas conocidas (1 crítica, varias altas)** → actualizado a 16.4.6. Zod → 4.6.7. `npm audit`: 0 vulnerabilidades.
2. **Límite de intentos de ingreso evitable cambiando la "dirección" de conexión** → ahora también hay límite por cuenta (10 cada 15 min) y se usa la dirección que pone el hosting.
3. **Contador de visitas aceptaba páginas inventadas** (se podía llenar la base gratuita con basura) → solo cuenta páginas reales.
4. **Cabeceras nuevas**: CSP (`frame-ancestors 'none'`, `form-action 'self'`, `object-src 'none'`, `base-uri 'self'`), COOP y HSTS (en producción).
5. **Enlaces de Studio**: solo `https://` públicos (bloquea `javascript:`, direcciones internas y con usuario/clave).
6. **Falla funcional**: "Guardar configuración" fallaba en Supabase porque faltaba el SQL nuevo → ahora guarda lo demás y avisa.
7. **Falla por la actualización de Zod**: las casillas sin marcar rompían el guardado de productos → corregido (lo detectaron las pruebas).

## Pendiente (requiere al propietario)
- **Token de Telegram expuesto en el chat y AÚN ACTIVO**: revocarlo en @BotFather con `/revoke` y guardar el nuevo con `npm run telegram:token`.
- **Supabase → Authentication → Sign In / Providers**: desactivar "Allow new users to sign up" (hoy una cuenta nueva no obtiene acceso, pero es mejor cerrarlo).
- Correr el SQL pendiente (migraciones 000003 a 000006).
- El límite de intentos es por servidor; en Vercel con varias instancias es una protección razonable, no absoluta (Supabase Auth tiene su propio límite).

Herramientas para repetir la revisión: `node scripts/revisar-enlaces.mjs`, `npm run secrets:scan`, `npm audit --omit=dev`, `npx vitest run`.

## Revisión del 25-11-2026 (ataques contra una copia local y lectura anónima de Supabase)
- Corregido: freno de contraseñas burlable falsificando la IP (ahora `x-nf-client-connection-ip`), cookie de sesión ilegible para la página (`httpOnly`, `secure`), CSP `script-src` en producción, aviso de Telegram que se perdía con muchos símbolos, fechas inexistentes, límite de descargas del PDF, errores de red que borraban la proforma escrita.
- Retirado: datos de ejemplo, copia de clientes en `contacts` (ya no se escribe; quedan las filas antiguas), foto de portada.
- Supabase como visitante anónimo: 14 tablas privadas rechazadas, 0 productos ocultos visibles, fotos privadas inaccesibles, registro de cuentas cerrado, 1 sola cuenta (administrador).
- Límites conocidos: los frenos son por instancia del servidor; el ingreso no pide segundo factor; una dirección mal escrita como `/trabajos/%E0%A4%A` da error 500 sin afectar a la web.
