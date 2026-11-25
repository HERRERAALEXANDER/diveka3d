-- =====================================================================
-- DIVEKA — registro de aceptación de términos y política de privacidad
-- Una fila por documento aceptado: cuándo, qué versión, qué texto y cómo.
-- Solo se agrega y se lee: nadie puede editar ni borrar desde la web.
-- =====================================================================

create table if not exists public.consents (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid references public.quotes (id) on delete set null,
  quote_code text not null,
  document text not null check (document in ('terminos', 'privacidad')),
  version text not null,
  statement text not null,
  method text not null,
  origin text not null,
  ip_hash text,
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  accepted_at timestamptz not null default now()
);
create index if not exists consents_quote_idx on public.consents (quote_id);
create index if not exists consents_code_idx on public.consents (quote_code);

alter table public.consents enable row level security;
drop policy if exists "admin lee consents" on public.consents;
create policy "admin lee consents" on public.consents for select to authenticated using (public.is_admin());

-- Los permisos por defecto dejaban editar y borrar: aquí se quitan.
revoke all on public.consents from anon, authenticated, service_role;
grant select on public.consents to authenticated;
grant select, insert on public.consents to service_role;
