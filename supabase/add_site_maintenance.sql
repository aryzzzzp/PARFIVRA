-- Jalankan sekali di Supabase SQL Editor untuk mengaktifkan mode maintenance.
create table if not exists public.site_settings (
  id text primary key check (id = 'site'),
  maintenance_enabled boolean not null default false,
  maintenance_message text not null default 'Kami sedang melakukan perawatan agar pengalaman berbelanja Anda semakin baik. Silakan kembali beberapa saat lagi.',
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Site settings readable by all" on public.site_settings;
create policy "Site settings readable by all"
  on public.site_settings for select using (true);

drop policy if exists "Admins manage site settings" on public.site_settings;
create policy "Admins manage site settings"
  on public.site_settings for all
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

insert into public.site_settings (id)
values ('site')
on conflict (id) do nothing;
