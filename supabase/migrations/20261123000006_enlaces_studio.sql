-- DIVEKA Studio: 5 enlaces a herramientas externas de creación de imágenes (editables en el panel).
alter table public.business_settings add column if not exists studio_links jsonb not null default '{}'::jsonb;
