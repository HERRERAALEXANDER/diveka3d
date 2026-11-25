-- =====================================================================
-- DIVEKA Studio 2.0 — biblioteca de diseños publicitarios y datos de envío
-- =====================================================================

-- Texto de cobertura de envíos: solo aparece en publicidades si el administrador lo confirma.
alter table public.business_settings add column if not exists shipping_note text default 'Realizamos envíos a Quito y a todo el Ecuador';
alter table public.business_settings add column if not exists shipping_confirmed boolean not null default false;

-- Diseño publicitario (uno por cada publicidad guardada).
create table if not exists public.studio_designs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  product_id uuid references public.products (id) on delete set null,
  object_kind text not null default 'otro',               -- tipo de objeto (helicoptero, mascota, portamedallas…)
  format text not null check (format in ('cuadrado', 'vertical', 'historia')),
  style text not null check (style in ('premium', 'creativa', 'comercial')),
  scene text not null default 'estudio',
  source_path text not null,                              -- foto ORIGINAL (cajón privado, nunca se modifica)
  cutout_path text,                                       -- recorte con fondo transparente
  texts jsonb not null default '{}'::jsonb,
  current_version integer not null default 1 check (current_version >= 1),
  preview_path text,                                      -- imagen de la última versión
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists studio_designs_product_idx on public.studio_designs (product_id);
create index if not exists studio_designs_created_idx on public.studio_designs (created_at desc);

-- Versiones de cada diseño (cada "Guardar" crea una versión nueva; las anteriores se conservan).
create table if not exists public.studio_design_versions (
  id uuid primary key default gen_random_uuid(),
  design_id uuid not null references public.studio_designs (id) on delete cascade,
  version integer not null check (version >= 1),
  design_json jsonb not null,
  image_path text not null,
  created_at timestamptz not null default now(),
  unique (design_id, version)
);

alter table public.studio_designs enable row level security;
alter table public.studio_design_versions enable row level security;

-- Solo administradores (el público no ve nada de Studio).
drop policy if exists "admin gestiona studio_designs" on public.studio_designs;
create policy "admin gestiona studio_designs" on public.studio_designs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin gestiona studio_design_versions" on public.studio_design_versions;
create policy "admin gestiona studio_design_versions" on public.studio_design_versions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.studio_designs, public.studio_design_versions to service_role, authenticated;
