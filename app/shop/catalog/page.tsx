import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import CatalogBrowser from '@/components/shop/CatalogBrowser'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { Product } from '@/types'

export const dynamic = 'force-dynamic'

async function getProducts(
  type: Product['product_type'] | 'all',
): Promise<{ products: Product[]; error: boolean }> {
  try {
    const supabase = await createServerSupabaseClient()
    let lastError: string | null = null

    for (const table of ['products', 'product']) {
      let query = supabase
        .from(table)
        .select('*')
        .order('is_featured', { ascending: false })
        .order('created_at', { ascending: false })

      if (type !== 'all') query = query.eq('product_type', type)

      const { data, error } = await query
      if (error) {
        lastError = error.message
        continue
      }

      return { products: (data || []) as Product[], error: false }
    }

    if (lastError) throw new Error(lastError)
    return { products: [], error: false }
  } catch (error) {
    console.error('Gagal memuat koleksi produk dari Supabase:', error)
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
  const productType: Product['product_type'] | 'all' =
    params.type === 'perfume' || params.type === 'clothing' ? params.type : 'all'
  const audience =
    params.audience === 'men' || params.audience === 'women' || params.audience === 'unisex'
      ? params.audience
      : null
  const category = params.category || 'all'
  const categories = productType === 'all'
    ? ['Semua', ...new Set([...CATEGORIES.perfume.slice(1), ...CATEGORIES.clothing.slice(1)])].sort((a, b) => a === 'Semua' ? -1 : b === 'Semua' ? 1 : a.localeCompare(b))
    : CATEGORIES[productType].slice(1)
  const productResult = await getProducts(productType)
  const collectionLabel = productType === 'perfume'
    ? 'PARFIVRA FRAGRANCE'
    : productType === 'clothing'
      ? 'CLOTCH WARDROBE'
      : 'PARFIVRA × CLOTCH'

  return (
    <div className="shop-clean">
      <Navbar variant="light" />
      <main className="catalog-page mx-auto max-w-7xl px-6 pb-24 pt-24 md:px-16">
        <section className={`catalog-intro catalog-intro-${productType}`} aria-label="Koleksi produk">
          <div className="catalog-intro-copy">
            <p className="catalog-eyebrow"><span /> {collectionLabel} · THE COLLECTION</p>
            <h1>COLLECTION</h1>
            <p>Parfum Parfivra dan pakaian Clotch, dipilih untuk menemani gaya keseharianmu.</p>
          </div>
          <div className="catalog-intro-image" role="img" aria-label="Kampanye koleksi Parfivra dan Clotch">
            <span className="catalog-image-caption">PARFIVRA × CLOTCH · SIGNATURE COLLECTION</span>
          </div>
        </section>

        <section id="catalog-products" className="catalog-products">
          {productResult.error ? (
            <div role="alert" className="catalog-load-error">
              <h2>Koleksi belum dapat dimuat</h2>
              <p>Periksa koneksi Supabase, tabel produk, dan izin baca publik. Setelah diperbaiki, muat ulang halaman koleksi.</p>
            </div>
          ) : (
            <CatalogBrowser
              products={productResult.products}
              productType={productType}
              category={category}
              audience={audience}
              categories={categories}
            />
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}
