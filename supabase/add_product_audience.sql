-- Jalankan sekali di Supabase SQL Editor untuk memisahkan koleksi pria dan wanita.
alter table public.products
  add column if not exists audience text not null default 'unisex';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_audience_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_audience_check
      check (audience in ('men', 'women', 'unisex'));
  end if;
end
$$;

notify pgrst, 'reload schema';
