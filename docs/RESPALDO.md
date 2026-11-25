# Copias de seguridad y restauración

## Modo local
Todo está en la carpeta `.data/` del proyecto (base de datos `db.json` y fotos en `storage/`).
- **Respaldar:** apaga la web y copia la carpeta `.data` a una memoria USB o a tu nube personal.
- **Restaurar:** apaga la web, reemplaza la carpeta `.data` por la copia y vuelve a encenderla.

## Modo Supabase (plan gratuito)
El plan gratuito **no incluye copias descargables automáticas**, así que conviene hacerlas a mano,
por ejemplo una vez por semana.

**Base de datos**
1. En Supabase: **Project Settings → Database → Connection string** (URI). La cadena incluye tu contraseña de base de datos: **no la compartas**.
2. Con PostgreSQL instalado en tu computadora:
   ```bash
   pg_dump "CADENA_DE_CONEXION" --schema=public --data-only -f respaldo-AAAA-MM-DD.sql
   ```
3. **Restaurar** (en un proyecto con las tablas ya creadas por la migración):
   ```bash
   psql "CADENA_DE_CONEXION" -f respaldo-AAAA-MM-DD.sql
   ```

**Fotos**
- En **Storage**, abre los cajones `public-media` y `private-uploads` y descarga las carpetas.
- `private-uploads` contiene fotos de clientes: guárdalas en un lugar privado.

## Recomendaciones
- Guarda al menos dos copias recientes en lugares distintos.
- Prueba restaurar una copia de vez en cuando, en un proyecto de prueba.
