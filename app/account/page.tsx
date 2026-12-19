import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import AccountDashboard, { type AccountOrder } from '@/components/account/AccountDashboard'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { isAuthSessionMissing } from '@/lib/auth-errors'
import { Product } from '@/types'

export const dynamic = 'force-dynamic'

export default async function AccountPage() {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  let orders: AccountOrder[] = []
  let wishlist: Product[] = []
  let ordersError: string | null = null
  let wishlistError: string | null = null

  const unexpectedAuthError = authError && !isAuthSessionMissing(authError)

  if (unexpectedAuthError) {
    console.error('Gagal memeriksa sesi akun:', authError.message)
    ordersError = 'Sesi akun belum dapat diperiksa. Coba muat ulang halaman.'
  } else if (user) {
    const { data: orderData, error: orderLoadError } = await supabase
      .from('orders')
      .select('id, created_at, status, total, items')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (orderLoadError) {
      console.error('Gagal memuat riwayat pesanan:', orderLoadError.message)
      ordersError = 'Riwayat pesanan belum dapat dimuat. Coba muat ulang halaman.'
    } else {
      orders = (orderData || []) as AccountOrder[]
    }

    const { data: wishlistRows, error: wishlistLoadError } = await supabase
      .from('product_wishlists')
      .select('product_id')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (wishlistLoadError) {
      console.error('Gagal memuat wishlist akun:', wishlistLoadError.message)
      wishlistError =
        wishlistLoadError.code === 'PGRST205' || wishlistLoadError.code === '42P01'
          ? 'Wishlist belum aktif. Jalankan migrasi add_product_wishlist.sql di Supabase.'
          : 'Wishlist belum dapat dimuat. Coba muat ulang halaman.'
    } else if (wishlistRows?.length) {
      const productIds = wishlistRows.map((row) => row.product_id)
      const { data: products, error: productsError } = await supabase
        .from('products')
        .select('*')
        .in('id', productIds)

      if (productsError) {
        console.error('Gagal memuat produk wishlist:', productsError.message)
        wishlistError = 'Produk wishlist belum dapat dimuat. Coba muat ulang halaman.'
      } else {
        const productById = new Map((products || []).map((product) => [product.id, product as Product]))
        wishlist = productIds
          .map((id) => productById.get(id))
          .filter((product): product is Product => Boolean(product))
      }
    }
  }

  const name = typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null

  return (
    <div className="shop-clean">
      <Navbar variant="light" mobileBackHref="/" mobileBackLabel="Beranda" />
      <AccountDashboard
        name={name}
        email={unexpectedAuthError ? null : user?.email ?? null}
        orders={orders}
        ordersError={ordersError}
        wishlist={wishlist}
        wishlistError={wishlistError}
      />
      <Footer />
    </div>
  )
}
