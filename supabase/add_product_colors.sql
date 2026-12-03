-- Jalankan sekali di Supabase SQL Editor untuk menambahkan varian warna pakaian.
alter table public.products
  add column if not exists colors jsonb not null default '[]'::jsonb;

do $$
begin
  if to_regclass('public.product') is not null then
    execute 'alter table public.product add column if not exists colors jsonb not null default ''[]''::jsonb';
  end if;
end
$$;

notify pgrst, 'reload schema';
