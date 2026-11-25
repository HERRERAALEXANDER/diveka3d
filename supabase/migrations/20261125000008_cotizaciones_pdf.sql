-- =====================================================================
-- DIVEKA — cotizaciones formales en PDF
-- Una fila por versión. Mientras es borrador se edita; al emitirla queda bloqueada
-- y cualquier cambio se hace en una versión nueva.
-- =====================================================================

create table if not exists public.quote_documents (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('quote', 'order')),
  entity_id uuid not null,
  number text not null unique,
  version integer not null check (version between 1 and 999),
  customer_name text not null,
  customer_phone text,
  customer_email text,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  discount numeric(10, 2) not null default 0 check (discount >= 0),
  shipping numeric(10, 2) not null default 0 check (shipping >= 0),
  deposit numeric(10, 2) not null default 0 check (deposit >= 0),
  delivery_date date,
  delivery text,
  payment_terms text,
  valid_until date not null,
  notes text,
  conditions text not null,
  issued_at timestamptz,
  created_by text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists quote_documents_entity_idx on public.quote_documents (entity_type, entity_id, version desc);

-- Lo que ya se envió al cliente no se puede cambiar. Borrar sí: hace falta si alguien pide eliminar sus datos.
create or replace function public.quote_documents_lock() returns trigger language plpgsql set search_path = '' as $$
begin
  if old.issued_at is not null then
    raise exception 'La cotización % ya fue emitida', old.number;
  end if;
  return new;
end $$;
drop trigger if exists quote_documents_lock on public.quote_documents;
create trigger quote_documents_lock before update on public.quote_documents for each row execute function public.quote_documents_lock();

alter table public.quote_documents enable row level security;
drop policy if exists "admin lee quote_documents" on public.quote_documents;
create policy "admin lee quote_documents" on public.quote_documents for select to authenticated using (public.is_admin());

revoke all on public.quote_documents from anon, authenticated, service_role;
grant select on public.quote_documents to authenticated;
grant select, insert, update, delete on public.quote_documents to service_role;
