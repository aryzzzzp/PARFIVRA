-- Jalankan sekali pada proyek Supabase yang sudah ada.
alter table public.products
  add column if not exists brand_name text,
  add column if not exists brand_origin text;

update public.products
set brand_name = case
      when product_type = 'clothing' then 'Clotch'
      else 'Parfivra'
    end
where brand_name is null or btrim(brand_name) = '';

update public.products
set brand_origin = 'own'
where brand_origin is null or btrim(brand_origin) = '';

alter table public.products
  alter column brand_name set default 'Parfivra',
  alter column brand_name set not null,
  alter column brand_origin set default 'own',
  alter column brand_origin set not null;

alter table public.products
  drop constraint if exists products_brand_origin_check;

alter table public.products
  add constraint products_brand_origin_check
  check (brand_origin in ('international', 'local', 'own'));

-- Simpan metadata brand sebagai snapshot agar histori penjualan tidak berubah
-- ketika nama atau klasifikasi produk diedit setelah pesanan dibuat.
create or replace function public.place_order(
  p_items jsonb,
  p_user_email text,
  p_shipping_name text,
  p_shipping_phone text,
  p_shipping_address text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_product public.products%rowtype;
  v_quantity integer;
  v_selected_size text;
  v_total integer := 0;
  v_order_items jsonb := '[]'::jsonb;
  v_order_id uuid;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang tidak boleh kosong';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity is null or v_quantity < 1 then
      raise exception 'Jumlah produk tidak valid';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'id')::uuid
    for update;

    if not found then
      raise exception 'Produk tidak ditemukan';
    end if;
    if v_product.stock < v_quantity then
      raise exception 'Stok % tidak mencukupi', v_product.name;
    end if;

    v_selected_size := nullif(btrim(v_item->>'size'), '');
    if v_product.product_type = 'clothing' and (
      v_selected_size is null
      or not (v_selected_size = any(coalesce(v_product.sizes, '{}'::text[])))
    ) then
      raise exception 'Pilih ukuran pakaian yang tersedia untuk %', v_product.name;
    end if;

    update public.products set stock = stock - v_quantity where id = v_product.id;
    v_total := v_total + (v_product.price * v_quantity);
    v_order_items := v_order_items || jsonb_build_array(jsonb_build_object(
      'id', v_product.id,
      'name', v_product.name,
      'price', v_product.price,
      'quantity', v_quantity,
      'size_ml', v_product.size_ml,
      'size', v_selected_size,
      'product_type', v_product.product_type,
      'brand_name', v_product.brand_name,
      'brand_origin', v_product.brand_origin
    ));
  end loop;

  insert into public.orders (user_id, user_email, items, total, status, shipping_name, shipping_phone, shipping_address)
  values (auth.uid(), p_user_email, v_order_items, v_total, 'pending', p_shipping_name, p_shipping_phone, p_shipping_address)
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(jsonb, text, text, text, text) from public;
grant execute on function public.place_order(jsonb, text, text, text, text) to anon, authenticated;
