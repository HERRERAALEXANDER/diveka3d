# Conectar Supabase (plan gratuito)

> Supabase es el servicio en la nube que guardará los productos, cotizaciones y fotos. El plan
> **Free** no pide tarjeta. Límites aproximados del plan gratuito: 500 MB de base de datos y 1 GB
> de archivos; las fotos se reducen automáticamente para no gastarlos. Si un proyecto gratuito no
> se usa durante unos días, Supabase lo "pausa"; se reactiva con un botón.

Haz **un paso a la vez** y avisa a Claude Code al terminar cada uno.

## 1. Crear la cuenta y el proyecto
1. Entra a **supabase.com** y pulsa **Start your project**.
2. Regístrate con tu correo o con GitHub. **No ingreses tarjeta.**
3. Pulsa **New project**. Nombre: `diveka`.
4. Crea una **contraseña de la base de datos** y guárdala en un lugar seguro. No la pegues en ningún chat.
5. Región: la más cercana disponible (por ejemplo, *South America (São Paulo)* o *US East*). Plan: **Free**.
6. Espera a que termine de crearse (unos minutos).

## 2. Crear las tablas
1. En el menú izquierdo entra a **SQL Editor** → **New query**.
2. Abre en tu computadora el archivo `supabase/migrations/20261122000001_esquema_inicial.sql`, copia **todo** su contenido y pégalo.
3. Pulsa **Run**. Debe decir *Success*.

## 2b. Dar permisos (proyectos nuevos)
En **SQL Editor** ejecuta también `supabase/migrations/20261122000002_permisos.sql`. Los proyectos nuevos de Supabase no dan acceso automático a las tablas.

## 3. Copiar la dirección y las claves
En **Project Settings** (engranaje) → **API Keys** y **Data API**:

| Dato de Supabase | Dónde se pega (archivo `.env.local`) | ¿Se puede compartir? |
|---|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL=` | Sí |
| Publishable key (`sb_publishable_...`) | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` | Sí |
| Secret key (`sb_secret_...`) | `SUPABASE_SECRET_KEY=` | **NO. Solo en `.env.local`. Nunca en chats ni capturas.** |

Abre `.env.local` con el Bloc de notas, pega cada dato después del `=` y guarda. La **Project URL** termina en `.supabase.co` (sin `/rest/v1/`).
Para la clave secreta es más seguro: cópiala en Supabase y ejecuta `npm run clave:secreta` (la guarda sin mostrarla).

## 4. Crear tu usuario administrador
1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Escribe tu correo y una contraseña segura. Marca **Auto Confirm User**.
3. Vuelve a **SQL Editor** y ejecuta (cambia el correo por el tuyo):

```sql
insert into public.profiles (id, role)
select id, 'admin' from auth.users where email = 'TU_CORREO_AQUI';
```

## 5. Activar el modo Supabase
En `.env.local` cambia `DATA_BACKEND=local` por `DATA_BACKEND=supabase`, guarda, y reinicia la web
(`Ctrl + C` y luego `npm run dev`). Ingresa a `/admin` con el correo y la contraseña del paso 4.

> Los datos que cargaste en modo local no se pasan solos a Supabase. Lo ideal es cargar los
> productos y fotos reales directamente cuando ya estés en modo Supabase.
