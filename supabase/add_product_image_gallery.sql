-- Tambahkan galeri gambar produk untuk pilihan foto pada katalog pakaian.
alter table public.products
  add column if not exists image_urls text[] not null default '{}';

do $$
begin
  if to_regclass('public.product') is not null then
    execute 'alter table public.product add column if not exists image_urls text[] not null default ''{}''';
  end if;
end
$$;
