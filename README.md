# ParFivra x Clotch

Website toko parfum ParFivra dan pakaian Clotch. Aplikasi menyediakan katalog publik, keranjang dan checkout melalui WhatsApp, akun pelanggan, ulasan produk, serta panel administrasi.

## Fitur

### Pelanggan dan pengunjung

- Melihat katalog parfum dan pakaian, mencari produk, serta menyaring koleksi.
- Melihat detail produk, galeri gambar yang dapat digeser, pilihan warna/ukuran, stok, dan rekomendasi.
- Memberi rating bintang dan ulasan setelah masuk ke akun.
- Menyimpan produk ke wishlist yang tersinkron ke akun Supabase.
- Mengelola keranjang, jumlah produk, ukuran, dan warna. Keranjang disimpan di browser perangkat, bukan disinkronkan antarperangkat.
- Membuat pesanan. Data pesanan dan pengurangan stok diproses oleh fungsi database `place_order`; konfirmasi dan pembayaran dilanjutkan melalui WhatsApp. Situs ini belum memproses pembayaran kartu atau payment gateway.
- Melihat riwayat pesanan dan wishlist di halaman akun.
- Memilih wilayah pengiriman Indonesia melalui API `wilayah.id`.

### Administrator

- Melihat ringkasan produk, pesanan, dan pengguna.
- Menambah, mengubah, dan menghapus produk, termasuk gambar, galeri, varian warna, ukuran, stok, dan harga.
- Melihat serta memperbarui status pesanan.
- Melihat direktori pelanggan.
- Mengubah konten Beranda dan Tentang Kami, mengunggah gambar, dan mengaktifkan mode maintenance.
- Halaman admin dibatasi untuk akun dengan `profiles.role = 'admin'`.

## Teknologi dan bahasa

| Bagian | Teknologi |
| --- | --- |
| Framework web | Next.js 14 App Router |
| UI | React 18 |
| Bahasa aplikasi | TypeScript dan TSX |
| Styling | Tailwind CSS dan CSS |
| Database | PostgreSQL yang dikelola Supabase |
| Bahasa database | SQL; fungsi dan trigger database menggunakan PL/pgSQL |
| Login dan sesi | Supabase Auth dan `@supabase/ssr` |
| File gambar | Supabase Storage |
| State keranjang | Zustand dengan penyimpanan browser |
| Hosting | Dapat dibangun dan dijalankan di Vercel |

JavaScript digunakan pada konfigurasi build seperti `next.config.js`. Antarmuka dan format tanggal/harga ditujukan untuk pengguna berbahasa Indonesia.

## Halaman utama

| URL | Kegunaan |
| --- | --- |
| `/` | Beranda |
| `/shop/catalog` | Katalog produk |
| `/shop/product/[id]` | Detail produk, ulasan, dan rekomendasi |
| `/shop/cart` | Keranjang dan checkout |
| `/account` | Riwayat pesanan dan wishlist |
| `/about` | Tentang brand |
| `/auth/login` | Login |
| `/auth/register` | Pendaftaran akun |
| `/admin` | Dashboard admin |
| `/admin/products` | Kelola produk |
| `/admin/orders` | Kelola pesanan |
| `/admin/users` | Direktori pengguna |
| `/admin/content` | Konten situs dan maintenance |
| `/api/indonesia-regions` | Data provinsi, kabupaten/kota, dan kecamatan |

## Menjalankan secara lokal

### Persyaratan

- Node.js 18.17 atau lebih baru.
- npm.
- Proyek Supabase yang sudah dikonfigurasi.

### Instalasi

```bash
npm install
```

Buat file `.env.local` di root proyek:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
NEXT_PUBLIC_WA_NUMBER=628xxxxxxxxxx
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` menerima publishable key Supabase atau anon key lama. Nomor WhatsApp ditulis dengan kode negara, tanpa tanda `+` atau spasi. Jangan pernah menaruh `service_role` key di variabel `NEXT_PUBLIC_*` atau di browser.

Jalankan server pengembangan:

```bash
npm run dev
```

Buka `http://localhost:3000`.

## Menyiapkan Supabase

Database menggunakan PostgreSQL. File SQL proyek berada di folder `supabase/`; menyimpan file migrasi ke GitHub **tidak** menjalankannya di database.

### Proyek Supabase baru

Jalankan melalui **Supabase Dashboard > SQL Editor**:

1. `supabase/schema.sql` untuk tabel, trigger pembuatan profil, fungsi dasar, dan kebijakan Row Level Security (RLS).
2. `supabase/setup_admin_products.sql` untuk kebijakan CRUD produk admin dan bucket gambar `site-assets`.
3. `supabase/fix_profile_role_security.sql` untuk memastikan peran admin hanya dapat diberikan melalui akses database tepercaya.
4. Migrasi fitur yang melengkapi schema dasar:
   - `supabase/add_product_sizes.sql` untuk memastikan fungsi checkout menyimpan pilihan ukuran dan warna.
   - `supabase/add_product_colors.sql` dan `supabase/add_product_image_gallery.sql` untuk varian pakaian dan galeri gambar.
   - `supabase/add_site_maintenance.sql` untuk pengaturan maintenance.

Schema dasar sudah memiliki tabel rating, wishlist, konten situs, tipe produk, dan audiens. Migrasi lain dalam folder `supabase/` ditujukan untuk memperbarui database lama atau memperbaiki konfigurasi tertentu:

| File | Kegunaan |
| --- | --- |
| `add_product_type.sql` | Menambahkan tipe parfum/pakaian ke database lama |
| `add_product_audience.sql` | Menambahkan audiens pria/wanita/unisex |
| `add_product_sizes.sql` | Ukuran pakaian dan fungsi transaksi checkout |
| `add_product_colors.sql` | Varian warna pakaian |
| `add_product_image_gallery.sql` | Galeri gambar produk |
| `add_product_reviews.sql` | Tabel, RLS, dan hak akses ulasan |
| `add_product_wishlist.sql` | Tabel, RLS, dan hak akses wishlist |
| `add_site_content_and_order_function.sql` | Konten halaman dan fungsi checkout untuk database lama |
| `add_site_maintenance.sql` | Pengaturan maintenance dan RLS |
| `add_site_assets_storage.sql` | Bucket dan policy gambar; tidak perlu dijalankan lagi jika `setup_admin_products.sql` sudah berhasil |
| `setup_admin_products.sql` | Policy CRUD produk dan storage untuk admin |
| `fix_products_crud.sql` | Memperbaiki policy CRUD produk bila akses admin bermasalah |
| `fix_profile_role_security.sql` | Memperbaiki pembuatan profil dan pembatasan perubahan peran |

Untuk database yang sudah berisi data, **jangan jalankan ulang `schema.sql` secara langsung**. Cadangkan database terlebih dahulu, lalu jalankan hanya migrasi yang belum diterapkan atau migrasi perbaikan yang diperlukan. Periksa hasil setiap perintah di SQL Editor.

### Membuat akun admin

1. Daftarkan akun melalui situs.
2. Di SQL Editor Supabase, ubah peran akun tersebut menggunakan email yang benar:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users where email = 'admin@example.com'
);
```

Peran tidak dapat ditetapkan dari form pendaftaran. Pastikan migrasi `fix_profile_role_security.sql` sudah dijalankan pada database yang telah dibuat sebelumnya.

## Perintah pemeriksaan

```bash
npm run lint
npx tsc --noEmit
npm run build
```

`npm run start` menjalankan hasil build produksi secara lokal.

## Struktur proyek

```text
app/                 Halaman, layout, dan API routes Next.js
components/          Komponen UI, katalog, akun, dan navigasi
hooks/               State keranjang
lib/                 Klien Supabase, utilitas, dan helper aplikasi
public/fonts/        Font lokal
supabase/            Schema dan migrasi SQL PostgreSQL
types/               Tipe TypeScript
middleware.ts        Pemeriksaan mode maintenance
next.config.js       Konfigurasi Next.js dan security headers
```

## Keamanan dan deployment

- Data pengguna dan admin dilindungi dengan Supabase RLS. Jangan menonaktifkan policy untuk mengatasi error akses.
- `NEXT_PUBLIC_SUPABASE_*` adalah konfigurasi publik untuk klien browser; jangan memasukkan secret atau service-role key ke kode.
- Security headers aplikasi dikonfigurasi di `next.config.js`.
- Vercel Firewall/WAF dan rate limit harus dikonfigurasi terpisah di dashboard Vercel; perubahan kode tidak otomatis mengaktifkan aturan WAF.
- Setelah SQL siap dan environment variables sudah ditambahkan ke Vercel, hubungkan repository ke Vercel dan deploy branch yang diinginkan.
- Pastikan domain callback/redirect Supabase Auth memuat domain produksi dan domain lokal yang dipakai.
