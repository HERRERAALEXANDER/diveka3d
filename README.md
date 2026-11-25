# DIVEKA Impresiones 3D — *Tus ideas, en tus manos*

Una sola plataforma con tres áreas que comparten los mismos datos:

| Área | Dirección | Para qué sirve |
|---|---|---|
| **Web pública** | `/`, `/catalogo`, `/trabajos`, `/personaliza`, `/contacto` | Atraer clientes y recibir solicitudes de cotización |
| **Panel privado** | `/admin` | Productos, fotos, trabajos, cotizaciones, pedidos, configuración e indicadores |
| **DIVEKA Studio** | `/admin/studio` | Enlaces a las herramientas externas de imágenes |

## Cómo verla en tu computadora

Necesitas tener instalado Node.js (ya lo tienes). En la carpeta del proyecto:

```bash
npm install            # solo la primera vez: descarga las piezas del proyecto
npm run setup:local    # solo la primera vez: crea tu contraseña del panel (anótala)
npm run dev            # enciende la web
```

Luego abre **http://localhost:3000** (web) y **http://localhost:3000/admin** (panel).
Para apagarla, presiona `Ctrl + C` en la ventana negra.

## Comandos útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Enciende la web en tu computadora |
| `npm run check` | Revisa el código y ejecuta todas las pruebas automáticas |
| `npm test` | Solo las pruebas automáticas |
| `npm run secrets:scan` | Busca claves escritas por error en el código |
| `npm run admin:password` | Cambia la contraseña del panel (modo local) |
| `npm run build` | Prepara la versión final para publicar |

## Dónde se guardan los datos

- **Modo local** (`DATA_BACKEND=local`, el actual): todo queda en la carpeta `.data/` de esta computadora. Es para trabajar y probar.
- **Modo Supabase** (`DATA_BACKEND=supabase`): base de datos gratuita en la nube. Guía paso a paso: [`docs/SUPABASE.md`](docs/SUPABASE.md).

## Documentos

- [`docs/SUPABASE.md`](docs/SUPABASE.md) — conectar la base de datos gratuita
- [`docs/RESPALDO.md`](docs/RESPALDO.md) — copias de seguridad y cómo restaurarlas
- [`docs/PUBLICAR.md`](docs/PUBLICAR.md) — lista de lo que falta para publicar de forma segura y gratuita
- [`docs/PENDIENTES.md`](docs/PENDIENTES.md) — pendientes y datos que necesita el propietario
- [`docs/capturas/`](docs/capturas) — capturas de las pantallas principales

## Estructura técnica (para quien programe)

```
src/app/(public)/        Web pública
src/app/admin/(panel)/   Panel privado (cada acción verifica al administrador: requireAdmin)
src/app/admin/ingresar/  Pantalla de ingreso
src/lib/services/        Lógica del negocio (una sola vez para ambos modos)
src/lib/store/           Almacén de datos: local (JSON) y Supabase
src/lib/files/           Archivos: cajón público y cajón privado
src/proxy.ts             Primera barrera de acceso a /admin
supabase/migrations/     Tablas, índices, restricciones, políticas RLS y cajones de archivos
tests/                   Pruebas automáticas (Vitest + PostgreSQL embebido)
```

Tecnología: Next.js 16, React 19, TypeScript, Tailwind CSS 4, Zod, sharp, Supabase (PostgreSQL, Auth y Storage).
