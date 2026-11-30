import Link from 'next/link'
import { redirect } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import ProductCard from '@/components/shop/ProductCard'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { Product } from '@/types'

export const dynamic = 'force-dynamic'

// Fungsi untuk mengambil data produk
async function getProducts(
  type: Product['product_type'],
  category?: string,
  audience?: Product['audience'],
): Promise<{ products: Product[]; error: boolean }> {
  try {
    const supabase = await createServerSupabaseClient()
    let lastError: string | null = null

    for (const table of ['products', 'product']) {
      let query = supabase
        .from(table)
        .select('*')
        .eq('product_type', type)
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })

      if (type === 'clothing' && audience) {
        query = query.eq('audience', audience)
      }

      if (category && category !== 'all') {
        query = query.eq('category', category)
      }

      const { data, error } = await query
      if (error) {
        lastError = error.message
        continue
      }

      return { products: (data || []) as Product[], error: false }
    }

    if (lastError) throw new Error(lastError)
    return { products: [], error: false }
  } catch (err) {
    console.error(`Gagal memuat koleksi ${type} dari Supabase:`, err)
    return { products: [], error: true }
  }
}

const CATEGORIES: Record<Product['product_type'], string[]> = {
  perfume: ['Semua', 'Floral', 'Woody', 'Oriental', 'Fresh', 'Gourmand'],
  clothing: ['Semua', 'Atasan', 'Bawahan', 'Outerwear', 'Aksesori'],
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ audience?: string; category?: string; type?: string }>
}) {
  const params = await searchParams
  const type = params.type === 'perfume' || params.type === 'clothing' ? params.type : null
  const requestedAudience =
    params.audience === 'men' || params.audience === 'women' || params.audience === 'unisex'
      ? params.audience
      : null
  const audience = type === 'clothing' ? requestedAudience : null

  if (!type) {
    if (requestedAudience) {
      redirect(`/shop/catalog?type=clothing&audience=${requestedAudience}`)
    }

    return (
      <>
        <Navbar />
        <main className="catalog-page catalog-chooser mx-auto max-w-7xl px-6 pb-24 pt-36 md:px-16">
          <header className="catalog-chooser-heading">
            <p className="catalog-eyebrow"><span /> PARFIVRA × CLOTCH · COLLECTION</p>
            <h1>Pilih cara Anda <em>berekspresi.</em></h1>
            <p>Dua dunia, satu identitas. Pilih koleksi untuk melihat produk dan kategori secara khusus.</p>
          </header>
          <div className="catalog-chooser-grid">
            <Link href="/shop/catalog?type=perfume" className="catalog-story-card catalog-story-bottle catalog-chooser-card">
              <span>01 · PARFIVRA FRAGRANCE</span>
              <strong>The art of<br />being remembered.</strong>
              <i>JELAJAHI KOLEKSI PARFUM ↗</i>
            </Link>
            <Link href="/shop/catalog?type=clothing" className="catalog-story-card catalog-story-tailoring catalog-chooser-card">
              <span>02 · CLOTCH CLOTHING</span>
              <strong>A considered<br />way to wear.</strong>
              <i>JELAJAHI KOLEKSI PAKAIAN ↗</i>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  const category = params.category || 'all'
  const productResult = await getProducts(type, category === 'all' ? undefined : category, audience || undefined)
  const { products } = productResult
  const activeType = type === 'perfume' ? 'Parfum' : 'Pakaian'

  return (
    <>
      <Navbar />
      <main className="catalog-page mx-auto max-w-7xl px-6 pb-24 pt-28 md:px-16">
        <section className={`catalog-intro catalog-intro-${type}`}>
          <div className="catalog-intro-copy">
            <p className="catalog-eyebrow"><span /> PARFIVRA × CLOTCH · THE COLLECTION</p>
            <h1>{type === 'perfume' ? <>The art of<br /><em>being remembered.</em></> : <>A considered<br /><em>way to wear.</em></>}</h1>
            <p>{type === 'perfume'
              ? 'Temukan aroma dengan karakter yang tinggal lebih lama dari sebuah pertemuan.'
              : 'Temukan pakaian esensial dengan potongan timeless, dibuat untuk keseharian.'}</p>
            <a href="#catalog-products" className="catalog-intro-link">Jelajahi {activeType} <span>↓</span></a>
          </div>
          <div className="catalog-intro-image" role="img" aria-label={type === 'perfume' ? 'Editorial wewangian Parfivra' : 'Editorial koleksi busana Clotch'}>
            <span className="catalog-image-mark">{type === 'perfume' ? 'P' : 'C'}<i>×</i></span>
            <span className="catalog-image-caption">{type === 'perfume' ? 'A SCENT THAT STAYS' : 'THE EVERYDAY, ELEVATED'}</span>
          </div>
          <span className="catalog-intro-index">{type === 'perfume' ? '01' : '02'} / SIGNATURE COLLECTION</span>
        </section>

        {type === 'clothing' && (
          <nav aria-label="Filter koleksi pakaian berdasarkan audiens" className="catalog-audience-filters">
            {[
              { label: 'Semua', value: '' },
              { label: 'Pria · Men', value: 'men' },
              { label: 'Wanita · Women', value: 'women' },
              { label: 'Unisex', value: 'unisex' },
            ].map((option) => (
              <Link
                key={option.label}
                href={`/shop/catalog?type=clothing${option.value ? `&audience=${option.value}` : ''}${category !== 'all' ? `&category=${encodeURIComponent(category)}` : ''}`}
                aria-current={(audience || '') === option.value ? 'page' : undefined}
                className={`catalog-audience-option ${(audience || '') === option.value ? 'catalog-audience-option-active' : ''}`}
              >
                {option.label}
              </Link>
            ))}
          </nav>
        )}

        <nav aria-label={`Filter kategori ${activeType}`} className="catalog-category-filters mb-12">
          {CATEGORIES[type].map((cat) => {
            const val = cat === 'Semua' ? 'all' : cat
            const active = category === val
            return (
              <a
                key={cat}
                href={`/shop/catalog?type=${type}${audience ? `&audience=${audience}` : ''}${val === 'all' ? '' : `&category=${encodeURIComponent(val)}`}`}
                aria-current={active ? 'page' : undefined}
                className={`px-5 py-2 text-xs tracking-widest uppercase transition-all duration-200 ${
                  active
                    ? 'bg-or text-noir'
                    : 'border border-or/30 text-gris-clair hover:border-or hover:text-or'
                }`}
              >
                {cat}
              </a>
            )
          })}
        </nav>

        <section id="catalog-products" className="catalog-products">
          <div className="catalog-products-heading">
            <div>
              <p className="catalog-eyebrow"><span /> {type === 'perfume' ? 'PARFIVRA FRAGRANCE' : 'CLOTCH WARDROBE'}</p>
              <h2>{category === 'all' ? `${audience ? `${audience === 'men' ? 'For Him' : audience === 'women' ? 'For Her' : 'Unisex'} · ` : ''}Signature collection` : category}</h2>
            </div>
            {products.length > 0 && <span className="catalog-results-count">{products.length} PRODUK</span>}
          </div>
        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : productResult.error ? (
          <div role="alert" className="border border-red-900/60 bg-red-950/20 px-6 py-8 text-sm text-gris-clair">
            <h3 className="mb-2 font-medium text-creme">Koleksi belum dapat dimuat</h3>
            <p>Periksa koneksi Supabase, tabel produk, dan izin baca publik. Setelah diperbaiki, muat ulang halaman koleksi.</p>
          </div>
        ) : (
          <div className={`catalog-empty catalog-empty-${type}`}>
            <div className="catalog-empty-note">
              <span className="catalog-empty-index">A NOTE FROM THE ATELIER · 0{type === 'perfume' ? '1' : '2'}</span>
              <h3>Koleksi terbaik<br /><em>dimulai dari detail.</em></h3>
              <p>Produk {type === 'perfume' ? 'parfum Parfivra' : 'pakaian Clotch'} sedang kami siapkan. Temukan ekspresi lainnya sementara waktu.</p>
              <Link href={`/shop/catalog?type=${type === 'perfume' ? 'clothing' : 'perfume'}`} className="catalog-empty-link">
                Jelajahi koleksi {type === 'perfume' ? 'Clotch' : 'Parfivra'} <span>↗</span>
              </Link>
            </div>
            <div className="catalog-story-grid">
              {type === 'perfume' ? (
                <>
                  <Link href="/about" className="catalog-story-card catalog-story-bottle">
                    <span>PARFIVRA · FRAGRANCE</span><strong>Leave a<br />lasting note.</strong><i>THE ART OF SCENT ↗</i>
                  </Link>
                  <Link href={`/shop/catalog?type=${type}${audience ? `&audience=${audience}` : ''}&category=Woody`} className="catalog-story-card catalog-story-woody">
                    <span>01 — WOODY</span><strong>Depth in<br />every note.</strong><i>EXPLORE THE MOOD ↗</i>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/about" className="catalog-story-card catalog-story-tailoring">
                    <span>CLOTCH · CLOTHING</span><strong>Quietly<br />distinctive.</strong><i>THE CLOTCH STORY ↗</i>
                  </Link>
                  <Link href={`/shop/catalog?type=${type}${audience ? `&audience=${audience}` : ''}&category=Atasan`} className="catalog-story-card catalog-story-wardrobe">
                    <span>01 — THE ESSENTIALS</span><strong>Made for<br />your everyday.</strong><i>EXPLORE THE EDIT ↗</i>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
        </section>
      </main>
      <Footer />
    </>
  )
}
