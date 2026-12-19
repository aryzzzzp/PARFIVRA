create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reviewer_name text not null default 'Pelanggan',
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (product_id, user_id)
);

alter table public.product_reviews enable row level security;

drop policy if exists "Product reviews readable by all" on public.product_reviews;
create policy "Product reviews readable by all"
  on public.product_reviews for select
  using (true);

drop policy if exists "Authenticated users create own product reviews" on public.product_reviews;
create policy "Authenticated users create own product reviews"
  on public.product_reviews for insert
  with check (auth.uid() = user_id);

grant select on public.product_reviews to anon, authenticated;
grant insert on public.product_reviews to authenticated;
