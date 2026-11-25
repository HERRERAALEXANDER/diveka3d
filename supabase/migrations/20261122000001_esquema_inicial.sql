-- =====================================================================
-- DIVEKA Impresiones 3D — esquema inicial (Supabase / PostgreSQL)
-- Pensado para el plan GRATUITO de Supabase: tablas simples, índices
-- justos y fotos optimizadas antes de guardarse.
-- =====================================================================

-- ---------- Funciones auxiliares ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- Perfiles de usuario (administradores) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);

-- ¿El usuario con sesión es administrador? (security definer: evita recursión en las políticas)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Configuración comercial (una sola fila) ----------
create table public.business_settings (
  id smallint primary key default 1 check (id = 1),
  business_name text not null default 'DIVEKA Impresiones 3D',
  slogan text not null default 'Tus ideas, en tus manos',
  whatsapp_number text not null default '593993459564',
  instagram_url text default 'https://www.instagram.com/diveka3d/',
  tiktok_url text,
  facebook_url text,
  contact_email text,
  city text,
  about text,
  response_note text,
  logo_path text,
  updated_at timestamptz not null default now()
);
insert into public.business_settings (id) values (1);

-- ---------- Categorías ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  slug text not null unique,
  description text,
  sort integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Productos (PRODUCTO DISPONIBLE: DIVEKA autoriza ofrecerlo) ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 2 and 120),
  category_id uuid references public.categories (id) on delete set null,
  short_description text,
  description text,
  features text[] not null default '{}',
  customization_options text[] not null default '{}',
  price numeric(10, 2) check (price is null or price >= 0), -- solo lo ingresa el administrador
  price_note text,
  availability text not null default 'bajo_pedido' check (availability in ('bajo_pedido', 'disponible', 'no_disponible')),
  availability_note text,
  status text not null default 'borrador' check (status in ('borrador', 'publicado', 'oculto')),
  is_featured boolean not null default false,
  is_sample boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_status_idx on public.products (status, is_featured, published_at desc);
create index products_category_idx on public.products (category_id);
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();

-- ---------- Imágenes y archivos públicos ----------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  owner_type text not null check (owner_type in ('product', 'work', 'brand')),
  owner_id uuid,
  path_lg text not null,
  path_sm text not null,
  width integer not null,
  height integer not null,
  alt text,
  sort integer not null default 0,
  use_in_marketing boolean not null default true,
  created_at timestamptz not null default now()
);
create index media_owner_idx on public.media (owner_type, owner_id, sort);

-- ---------- Portafolio (TRABAJO REALIZADO: ejemplo, no es oferta) ----------
create table public.works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 2 and 120),
  description text,
  category_id uuid references public.categories (id) on delete set null,
  linked_product_id uuid references public.products (id) on delete set null,
  status text not null default 'publicado' check (status in ('publicado', 'oculto')),
  is_featured boolean not null default false,
  is_sample boolean not null default false,
  completed_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index works_status_idx on public.works (status, is_featured, created_at desc);
create trigger works_touch before update on public.works for each row execute function public.touch_updated_at();

-- ---------- Contactos (datos personales: SOLO administradores) ----------
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  email text,
  instagram text,
  preferred_channel text not null check (preferred_channel in ('whatsapp', 'llamada', 'instagram', 'correo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index contacts_phone_idx on public.contacts (phone);

-- ---------- Cotizaciones ----------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  contact_id uuid references public.contacts (id) on delete set null,
  name text not null,
  preferred_channel text not null check (preferred_channel in ('whatsapp', 'llamada', 'instagram', 'correo')),
  phone text not null,
  email text,
  instagram text,
  product_type text not null,
  product_id uuid references public.products (id) on delete restrict, -- se conserva el historial
  description text not null check (char_length(description) between 10 and 2000),
  quantity integer check (quantity is null or quantity between 1 and 10000),
  desired_date date,
  notes text,
  consent_at timestamptz not null,
  status text not null default 'nueva' check (status in ('nueva', 'en_revision', 'cotizada', 'aceptada', 'rechazada', 'cancelada')),
  quoted_amount numeric(10, 2) check (quoted_amount is null or quoted_amount >= 0),
  internal_notes text,
  source text not null default 'web',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quotes_status_idx on public.quotes (status, created_at desc);
create trigger quotes_touch before update on public.quotes for each row execute function public.touch_updated_at();

create table public.quote_attachments (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  path text not null,
  original_name text not null,
  content_type text not null check (content_type in ('image/webp', 'image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  width integer not null,
  height integer not null,
  created_at timestamptz not null default now()
);
create index quote_attachments_quote_idx on public.quote_attachments (quote_id);

-- ---------- Pedidos ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  quote_id uuid unique references public.quotes (id) on delete restrict, -- UNA cotización = máximo UN pedido
  contact_id uuid references public.contacts (id) on delete set null,
  customer_name text not null,
  customer_phone text,
  product_id uuid references public.products (id) on delete restrict,
  description text not null,
  quantity integer not null default 1 check (quantity between 1 and 10000),
  approved_amount numeric(10, 2) check (approved_amount is null or approved_amount >= 0),
  due_date date,
  delivered_at timestamptz,
  status text not null default 'pendiente_confirmar' check (status in (
    'pendiente_confirmar', 'confirmado', 'en_preparacion', 'en_impresion', 'en_acabado', 'listo', 'entregado', 'cancelado')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, created_at desc);
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();

-- ---------- Historial de estados ----------
create table public.status_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('quote', 'order')),
  entity_id uuid not null,
  from_status text,
  to_status text not null,
  note text,
  actor text not null,
  created_at timestamptz not null default now()
);
create index status_history_entity_idx on public.status_history (entity_type, entity_id, created_at desc);

-- ---------- DIVEKA Studio: campañas y recursos ----------
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  product_id uuid references public.products (id) on delete set null,
  objective text not null check (objective in (
    'presentar_producto', 'conseguir_consultas', 'promocionar_personalizado', 'mostrar_proceso', 'aumentar_interaccion', 'temporada')),
  season text,
  channels text[] not null default '{}',
  status text not null default 'borrador' check (status in ('borrador', 'lista', 'usada')),
  generator text not null default 'plantilla' check (generator in ('plantilla', 'ia')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index campaigns_created_idx on public.campaigns (created_at desc);
create trigger campaigns_touch before update on public.campaigns for each row execute function public.touch_updated_at();

create table public.campaign_assets (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  channel text not null check (channel in ('facebook_marketplace', 'instagram', 'tiktok', 'facebook', 'whatsapp_estado')),
  format text not null check (format in ('cuadrado', 'vertical', 'historia')),
  media_id uuid references public.media (id) on delete set null,
  headline text not null,
  body_short text not null,
  body_long text not null,
  cta text not null,
  hashtags text[] not null default '{}',
  script jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index campaign_assets_campaign_idx on public.campaign_assets (campaign_id);

-- ---------- Registro de actividad ----------
create table public.activity_log (
  id uuid primary key default gen_random_uuid(),
  actor text not null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  summary text not null,
  created_at timestamptz not null default now()
);
create index activity_log_created_idx on public.activity_log (created_at desc);

-- ---------- Indicadores (visitas y clics, sin datos personales) ----------
create table public.page_views (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  path text not null,
  kind text not null check (kind in ('view', 'whatsapp_click', 'instagram_click', 'tiktok_click')),
  count integer not null default 0,
  unique (day, path, kind)
);

-- =====================================================================
-- SEGURIDAD: políticas de acceso por filas (RLS)
-- El servidor de la web usa la clave secreta solo DESPUÉS de verificar permisos.
-- Estas políticas protegen los datos si alguien usa la clave pública directamente:
-- el público solo puede LEER lo publicado; nada privado (clientes, cotizaciones, pedidos).
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.business_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.media enable row level security;
alter table public.works enable row level security;
alter table public.contacts enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_attachments enable row level security;
alter table public.orders enable row level security;
alter table public.status_history enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_assets enable row level security;
alter table public.activity_log enable row level security;
alter table public.page_views enable row level security;

-- Lectura pública SOLO de lo publicado
create policy "publico lee configuracion" on public.business_settings for select to anon, authenticated using (true);
create policy "publico lee categorias activas" on public.categories for select to anon, authenticated using (is_active);
create policy "publico lee productos publicados" on public.products for select to anon, authenticated using (status = 'publicado');
create policy "publico lee trabajos publicados" on public.works for select to anon, authenticated using (status = 'publicado');
create policy "publico lee fotos publicadas" on public.media for select to anon, authenticated using (
  owner_type = 'brand'
  or (owner_type = 'product' and exists (select 1 from public.products p where p.id = owner_id and p.status = 'publicado'))
  or (owner_type = 'work' and exists (select 1 from public.works w where w.id = owner_id and w.status = 'publicado'))
);

-- Perfil propio
create policy "usuario lee su perfil" on public.profiles for select to authenticated using (id = auth.uid());

-- Administradores: acceso completo
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'business_settings', 'categories', 'products', 'media', 'works', 'contacts', 'quotes',
    'quote_attachments', 'orders', 'status_history', 'campaigns', 'campaign_assets', 'activity_log', 'page_views'
  ] loop
    execute format(
      'create policy "admin gestiona %1$s" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- =====================================================================
-- ALMACENAMIENTO: dos cajones separados
--   public-media    -> fotos de catálogo, trabajos y logo (lectura pública)
--   private-uploads -> fotos de clientes (solo administradores)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 5242880, array['image/webp', 'image/png', 'image/jpeg']),
  ('private-uploads', 'private-uploads', false, 10485760, array['image/webp', 'image/png', 'image/jpeg'])
on conflict (id) do nothing;

create policy "admin gestiona archivos publicos" on storage.objects for all to authenticated
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());

create policy "admin gestiona archivos privados" on storage.objects for all to authenticated
  using (bucket_id = 'private-uploads' and public.is_admin())
  with check (bucket_id = 'private-uploads' and public.is_admin());
-- (No hay ninguna política para "anon" en private-uploads: el público no puede ver ni listar esos archivos.)
