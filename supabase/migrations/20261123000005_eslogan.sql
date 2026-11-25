-- Eslogan oficial actualizado por el propietario (23-nov-2026).
alter table public.business_settings alter column slogan set default 'Tus ideas, toman forma';
update public.business_settings set slogan = 'Tus ideas, toman forma' where id = 1;
