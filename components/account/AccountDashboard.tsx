'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { PackageOpen } from 'lucide-react'
import { formatPrice } from '@/lib/utils'
import { Product } from '@/types'
import ProductCard from '@/components/shop/ProductCard'
import WishlistToggle from '@/components/account/WishlistToggle'

export type AccountOrder = {
  id: string
  created_at: string
  status: string
  total: number
  items: {
    id: string
    name: string
    price: number
    quantity: number
    size?: string | null
    product_type?: string
    size_ml?: number | null
  }[]
}

const ORDER_STATUSES: Record<string, string> = {
  pending: 'Menunggu konfirmasi',
  processing: 'Diproses',
  shipped: 'Dikirim',
  delivered: 'Selesai',
  cancelled: 'Dibatalkan',
}

export default function AccountDashboard({
  name,
  email,
  orders,
  ordersError,
  wishlist,
  wishlistError,
}: {
  name: string | null
  email: string | null
  orders: AccountOrder[]
  ordersError: string | null
  wishlist: Product[]
  wishlistError: string | null
}) {
  const [activeTab, setActiveTab] = useState<'orders' | 'wishlist'>('orders')
  const [statusFilter, setStatusFilter] = useState('all')
  const [wishlistProducts, setWishlistProducts] = useState(wishlist)
  const filteredOrders = useMemo(
    () => statusFilter === 'all' ? orders : orders.filter((order) => order.status === statusFilter),
    [orders, statusFilter],
  )

  return (
    <main className="shop-account-page">
      <div className="shop-account-container">
        <header className="shop-account-heading">
          <p>PARFIVRA · MEMBER SPACE</p>
          <h1>Akun Saya</h1>
          {email && <span>{name ? `${name} · ` : ''}{email}</span>}
        </header>

        {!email && (
          <section className="shop-account-signin">
            <p>Masuk atau buat akun untuk melihat riwayat dan melacak pesanan.</p>
            <div>
              <Link href="/auth/login?next=%2Faccount">Login</Link>
              <Link href="/auth/register?next=%2Faccount">Daftar</Link>
            </div>
          </section>
        )}

        <section className="shop-account-panel" aria-label="Aktivitas akun">
          <div className="shop-account-tabs" role="tablist" aria-label="Aktivitas akun">
            <button
              type="button"
              role="tab"
              id="account-orders-tab"
              aria-selected={activeTab === 'orders'}
              aria-controls="account-orders-panel"
              onClick={() => setActiveTab('orders')}
            >
              Pesanan ({orders.length})
            </button>
            <button
              type="button"
              role="tab"
              id="account-wishlist-tab"
              aria-selected={activeTab === 'wishlist'}
              aria-controls="account-wishlist-panel"
              onClick={() => setActiveTab('wishlist')}
            >
              Wishlist
            </button>
          </div>

          {activeTab === 'orders' ? (
            <div id="account-orders-panel" role="tabpanel" aria-labelledby="account-orders-tab">
              <div className="shop-account-orders-toolbar">
                <h2>Order Saya ({filteredOrders.length})</h2>
                <label>
                  <span className="sr-only">Filter status pesanan</span>
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="all">Semua status</option>
                    {Object.entries(ORDER_STATUSES).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              {ordersError ? (
                <p className="shop-account-error" role="alert">{ordersError}</p>
              ) : filteredOrders.length ? (
                <div className="shop-account-order-list">
                  {filteredOrders.map((order) => (
                    <article key={order.id} className="shop-account-order">
                      <header>
                        <div>
                          <span>Pesanan #{order.id.slice(0, 8).toUpperCase()}</span>
                          <time dateTime={order.created_at}>
                            {new Intl.DateTimeFormat('id-ID', {
                              day: 'numeric',
                              month: 'long',
                              year: 'numeric',
                            }).format(new Date(order.created_at))}
                          </time>
                        </div>
                        <span className={`shop-account-status is-${order.status}`}>
                          {ORDER_STATUSES[order.status] || order.status}
                        </span>
                      </header>
                      <ul>
                        {order.items.map((item, index) => (
                          <li key={`${item.id}-${index}`}>
                            <span>{item.name}{item.size ? ` · ${item.size}` : ''} × {item.quantity}</span>
                            <span>{formatPrice(item.price * item.quantity)}</span>
                          </li>
                        ))}
                      </ul>
                      <footer>
                        <span>Total pesanan</span>
                        <strong>{formatPrice(order.total)}</strong>
                      </footer>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="shop-account-empty">
                  <PackageOpen size={36} strokeWidth={1.4} aria-hidden="true" />
                  <h3>{ordersError ? 'Pesanan belum dapat dimuat' : 'Tidak ada pesanan'}</h3>
                  <p>{statusFilter === 'all' ? 'Silakan buat pesanan untuk melihat riwayatnya di sini.' : 'Tidak ada pesanan dengan status ini.'}</p>
                  {!ordersError && (
                    <Link href="/shop/catalog">Jelajahi koleksi</Link>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div id="account-wishlist-panel" role="tabpanel" aria-labelledby="account-wishlist-tab">
              {wishlistError ? (
                <p className="shop-account-error" role="alert">{wishlistError}</p>
              ) : wishlistProducts.length ? (
                <div className="shop-account-wishlist-grid">
                  {wishlistProducts.map((product) => (
                    <div key={product.id} className="shop-account-wishlist-item">
                      <ProductCard product={product} compact catalogTile />
                      <WishlistToggle
                        productId={product.id}
                        returnTo="/account"
                        onSavedChange={(saved) => {
                          if (!saved) setWishlistProducts((current) => current.filter((item) => item.id !== product.id))
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="shop-account-empty">
                  <p>Belum ada produk di wishlist.</p>
                  <Link href="/shop/catalog">Jelajahi koleksi</Link>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
