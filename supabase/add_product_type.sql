-- Jalankan sekali di Supabase SQL Editor untuk memisahkan katalog parfum dan pakaian.
alter table public.products
  add column if not exists product_type text not null default 'perfume';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'products_product_type_check'
      and conrelid = 'public.products'::regclass
  ) then
    alter table public.products
      add constraint products_product_type_check
      check (product_type in ('perfume', 'clothing'));
  end if;

  if to_regclass('public.product') is not null then
    execute 'alter table public.product add column if not exists product_type text not null default ''perfume''';

    if not exists (
      select 1
      from pg_constraint
      where conname = 'product_product_type_check'
        and conrelid = 'public.product'::regclass
    ) then
      execute 'alter table public.product add constraint product_product_type_check check (product_type in (''perfume'', ''clothing''))';
    end if;
  end if;
end
$$;
