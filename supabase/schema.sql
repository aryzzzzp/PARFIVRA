-- ============================================================
-- ParFivra Parfum - Supabase Schema
-- Jalankan di Supabase SQL Editor
-- ============================================================

-- PROFILES (extend auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  role text default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data->>'full_name',
    'customer'
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper for RLS policies
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql stable security definer set search_path = public;

-- PRODUCTS
create table public.products (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  price integer not null,
  image_url text,
  product_type text not null default 'perfume' check (product_type in ('perfume', 'clothing')),
  brand_name text not null default 'Parfivra',
  brand_origin text not null default 'own' check (brand_origin in ('international', 'local', 'own')),
  audience text not null default 'unisex' check (audience in ('men', 'women', 'unisex')),
  category text default 'Floral',
  sizes text[] not null default '{}',
  accord text,
  size_ml integer default 50,
  stock integer default 0,
  is_featured boolean default false,
  created_at timestamptz default now()
);

-- PRODUCT REVIEWS
create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null default 'Pelanggan',
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

-- PRODUCT WISHLISTS
create table public.product_wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ORDERS
create table public.orders (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id),
  user_email text,
  items jsonb not null,
  total integer not null,
  status text default 'pending'
    check (status in ('pending','processing','shipped','delivered','cancelled')),
  shipping_name text not null,
  shipping_phone text,
  shipping_address text,
  notes text,
  created_at timestamptz default now()
);

-- Buat pesanan dan kurangi stok dalam satu transaksi yang aman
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
      'id', v_product.id, 'name', v_product.name, 'price', v_product.price,
      'quantity', v_quantity, 'size_ml', v_product.size_ml,
      'size', v_selected_size, 'product_type', v_product.product_type,
      'brand_name', v_product.brand_name, 'brand_origin', v_product.brand_origin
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
-- SITE CONTENT (Beranda dan Tentang Kami)
create table public.site_pages (
  slug text primary key check (slug in ('home', 'about')),
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz default now()
);
-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_reviews enable row level security;
alter table public.product_wishlists enable row level security;
alter table public.orders enable row level security;
alter table public.site_pages enable row level security;

-- Profiles
create policy "Users read own profile"
  on public.profiles for select using (auth.uid() = id);

create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id and role = 'customer')
  with check (auth.uid() = id and role = 'customer');

create policy "Admins read profiles"
  on public.profiles for select using (public.is_admin());

create policy "Admins update profiles"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Products
create policy "Products readable by all"
  on public.products for select using (true);

create policy "Admins manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Product reviews
create policy "Product reviews readable by all"
  on public.product_reviews for select using (true);

create policy "Authenticated users create own product reviews"
  on public.product_reviews for insert
  with check (auth.uid() = user_id);

grant select on public.product_reviews to anon, authenticated;
grant insert on public.product_reviews to authenticated;

-- Product wishlists
create policy "Users read own product wishlist"
  on public.product_wishlists for select
  using (auth.uid() = user_id);

create policy "Users add to own product wishlist"
  on public.product_wishlists for insert
  with check (auth.uid() = user_id);

create policy "Users remove from own product wishlist"
  on public.product_wishlists for delete
  using (auth.uid() = user_id);

grant select, insert, delete on public.product_wishlists to authenticated;

-- Orders
create policy "Users read own orders"
  on public.orders for select using (auth.uid() = user_id);

create policy "Users and guests create orders"
  on public.orders for insert with check (user_id is null or auth.uid() = user_id);

create policy "Admins manage orders"
  on public.orders for all
  using (public.is_admin())
  with check (public.is_admin());

-- Site pages
create policy "Site pages readable by all"
  on public.site_pages for select using (true);

create policy "Admins manage site pages"
  on public.site_pages for all
  using (public.is_admin())
  with check (public.is_admin());
-- ============================================================
-- SAMPLE DATA (opsional - hapus jika tidak perlu)
-- ============================================================

insert into public.products (name, description, price, category, accord, size_ml, stock, is_featured) values
  ('Nuit de Bois', 'Oud gelap berpadu kayu cendana dan amber hangat. Tahan lama sepanjang malam.', 1850000, 'Woody', 'Oud - Sandalwood - Amber', 50, 15, true),
  ('Rose Eternelle', 'Rosa Bulgaria yang mewah dengan sentuhan melati dan musk putih bersih.', 2200000, 'Floral', 'Rose - Jasmine - Musk Blanc', 50, 8, true),
  ('Ocean Bleu', 'Segar seperti angin laut pagi hari dengan bergamot dan cedar.', 1650000, 'Fresh', 'Sea Salt - Bergamot - Cedar', 50, 20, true);

-- ============================================================
-- UNTUK MEMBUAT AKUN ADMIN:
-- 1. Daftar akun biasa lewat website
-- 2. Lalu jalankan query ini (ganti email@anda.com):
-- ============================================================

-- update public.profiles
-- set role = 'admin'
-- where id = (
--   select id from auth.users where email = 'email@anda.com'
-- );



