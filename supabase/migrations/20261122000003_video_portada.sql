-- Video corto de portada (trabajo real de DIVEKA) para la web pública.
-- 1) Nueva columna en la configuración del negocio.
alter table public.business_settings add column if not exists hero_video_path text;

-- 2) El cajón público acepta también videos MP4/WebM de hasta 20 MB (dentro del plan gratuito).
update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array['image/webp', 'image/png', 'image/jpeg', 'video/mp4', 'video/webm']
where id = 'public-media';
