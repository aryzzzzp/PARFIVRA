import { notFound } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import ProductDetails from '@/components/shop/ProductDetails'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { Product } from '@/types'

export const dynamic = 'force-dynamic'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle()

  if (error) {
    console.error('Gagal memuat detail produk:', error)
    return (
      <>
        <Navbar />
        <main className="mx-auto min-h-[60vh] max-w-3xl px-6 pb-24 pt-40">
          <div role="alert" className="border border-red-900/60 bg-red-950/20 px-6 py-8 text-sm text-gris-clair">
            <h1 className="mb-2 font-display text-2xl text-creme">Detail produk belum dapat dimuat</h1>
            <p>Periksa koneksi Supabase, lalu muat ulang halaman.</p>
          </div>
        </main>
        <Footer />
      </>
    )
  }

  if (!data) notFound()

  const { data: relatedProducts, error: recommendationsError } = await supabase
    .from('products')
    .select('*')
    .eq('product_type', data.product_type)
    .neq('id', id)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(8)

  if (recommendationsError) console.error('Gagal memuat rekomendasi produk:', recommendationsError.message)
  const recommendations = ((relatedProducts || []) as Product[])
    .sort((a, b) => Number(b.category === data.category) - Number(a.category === data.category))
    .slice(0, 4)

  return (
    <div className="shop-clean">
      <Navbar variant="light" mobileBackHref="/" mobileBackLabel="Beranda" />
      <ProductDetails product={data as Product} recommendations={recommendations} />
      <Footer />
    </div>
  )
}
