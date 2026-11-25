-- =====================================================================
-- DIVEKA — permisos explícitos sobre las tablas
-- Los proyectos nuevos de Supabase no dan acceso automático a las tablas
-- creadas por SQL. Aquí se otorga el MÍNIMO necesario; las políticas RLS
-- de la migración anterior siguen decidiendo qué filas ve cada quien.
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Servidor de la web (clave secreta): acceso completo, solo tras verificar permisos en el código.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Público (clave publicable): solo LECTURA de lo que puede ser público.
-- RLS además filtra para que solo vea lo publicado.
grant select on public.business_settings, public.categories, public.products, public.media, public.works to anon;

-- Usuarios con sesión: RLS solo deja pasar a los administradores.
grant select, insert, update, delete on all tables in schema public to authenticated;

grant execute on function public.is_admin() to anon, authenticated, service_role;

-- Tablas que se creen en el futuro: el servidor tendrá acceso; el público, ninguno por defecto.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
