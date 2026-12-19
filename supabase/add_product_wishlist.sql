create table if not exists public.product_wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.product_wishlists enable row level security;

drop policy if exists "Users read own product wishlist" on public.product_wishlists;
create policy "Users read own product wishlist"
  on public.product_wishlists for select
  using (auth.uid() = user_id);

drop policy if exists "Users add to own product wishlist" on public.product_wishlists;
create policy "Users add to own product wishlist"
  on public.product_wishlists for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users remove from own product wishlist" on public.product_wishlists;
create policy "Users remove from own product wishlist"
  on public.product_wishlists for delete
  using (auth.uid() = user_id);

grant select, insert, delete on public.product_wishlists to authenticated;
