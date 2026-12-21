import { createServerSupabaseClient } from '@/lib/supabase-server'
import { formatPrice } from '@/lib/utils'
import { Activity, Package, ShoppingBag, Sparkles, Users } from 'lucide-react'

type BrandOrigin = 'international' | 'local' | 'own' | 'unknown'

type SalesItem = {
  id?: string
  name?: string
  brand_name?: string | null
  brand_origin?: string | null
  quantity?: number
  price?: number
}

type SalesOrder = {
  created_at: string
  status: string
  items: SalesItem[] | null
}

type BrandSales = {
  name: string
  origin: BrandOrigin
  units: number
  revenue: number
}

const ORIGIN_DETAILS: Record<BrandOrigin, { label: string; color: string }> = {
  international: { label: 'Brand luar / internasional', color: 'text-blue-300' },
  local: { label: 'Brand lokal', color: 'text-emerald-300' },
  own: { label: 'Brand sendiri', color: 'text-or' },
  unknown: { label: 'Belum diklasifikasi', color: 'text-gris-clair' },
}

function isBrandOrigin(value: string | null | undefined): value is BrandOrigin {
  return value === 'international' || value === 'local' || value === 'own'
}

export default async function AdminDashboard() {
  const supabase = await createServerSupabaseClient()
  const now = new Date()
  const currentPeriodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
  const previousPeriodStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)
  const salesWindowStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)

  const [
    { count: productCount },
    { count: orderCount },
    { count: userCount },
    { data: recentOrders, error: recentOrdersError },
    { data: products, error: productsError },
    { data: salesOrders, error: salesError },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase
      .from('orders')
      .select('id, shipping_name, user_email, total, status, created_at')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('products').select('id, brand_name, brand_origin'),
    supabase
      .from('orders')
      .select('created_at, status, items')
      .gte('created_at', salesWindowStart.toISOString())
      .order('created_at', { ascending: false }),
  ])

  const stats = [
    { label: 'Total Produk', value: productCount ?? 0, icon: Package, color: 'text-or' },
    { label: 'Total Pesanan', value: orderCount ?? 0, icon: ShoppingBag, color: 'text-green-400' },
    { label: 'Total Pengguna', value: userCount ?? 0, icon: Users, color: 'text-blue-400' },
  ]

  const productById = new Map(
    (products || []).map((product) => [product.id, product]),
  )
  const salesByBrand = new Map<string, BrandSales>()
  const currentUnitsByBrand = new Map<string, number>()
  const previousUnitsByBrand = new Map<string, number>()
  let currentUnits = 0
  let previousUnits = 0

  for (const order of (salesOrders || []) as SalesOrder[]) {
    if (order.status === 'cancelled') continue
    const orderDate = new Date(order.created_at)
    if (orderDate < salesWindowStart || orderDate > now) continue

    for (const item of Array.isArray(order.items) ? order.items : []) {
      const quantity = Number(item.quantity)
      const price = Number(item.price)
      if (!Number.isFinite(quantity) || quantity <= 0) continue

      const product = item.id ? productById.get(item.id) : undefined
      const origin: BrandOrigin = isBrandOrigin(item.brand_origin)
        ? item.brand_origin
        : isBrandOrigin(product?.brand_origin)
          ? product.brand_origin
          : 'unknown'
      const brandName = item.brand_name?.trim() || product?.brand_name?.trim() || 'Brand tidak diketahui'
      const brandKey = `${origin}:${brandName.toLocaleLowerCase('id-ID')}`
      const current = salesByBrand.get(brandKey) || { name: brandName, origin, units: 0, revenue: 0 }

      current.units += quantity
      current.revenue += Number.isFinite(price) && price >= 0 ? price * quantity : 0
      salesByBrand.set(brandKey, current)

      if (orderDate >= currentPeriodStart) {
        currentUnits += quantity
        currentUnitsByBrand.set(brandKey, (currentUnitsByBrand.get(brandKey) || 0) + quantity)
      } else if (orderDate >= previousPeriodStart) {
        previousUnits += quantity
        previousUnitsByBrand.set(brandKey, (previousUnitsByBrand.get(brandKey) || 0) + quantity)
      }
    }
  }

  const sortedBrands = [...salesByBrand.values()].sort(
    (a, b) => b.units - a.units || b.revenue - a.revenue,
  )
  const brandGroups: BrandOrigin[] = ['international', 'local', 'own', 'unknown']
  const rankedBrands = brandGroups.map((origin) => ({
    origin,
    brands: sortedBrands.filter((brand) => brand.origin === origin),
  }))

  const growthBrands = [...currentUnitsByBrand.entries()]
    .map(([key, units]) => ({
      name: salesByBrand.get(key)?.name || 'Brand',
      growth: previousUnitsByBrand.has(key)
        ? (units - (previousUnitsByBrand.get(key) || 0)) / (previousUnitsByBrand.get(key) || 1)
        : 1,
      units,
    }))
    .filter((brand) => brand.units > 0 && brand.growth > 0)
    .sort((a, b) => b.growth - a.growth)
  const decliningBrands = [...previousUnitsByBrand.entries()]
    .map(([key, units]) => ({
      name: salesByBrand.get(key)?.name || 'Brand',
      previousUnits: units,
      currentUnits: currentUnitsByBrand.get(key) || 0,
    }))
    .filter((brand) => brand.currentUnits < brand.previousUnits)
    .sort((a, b) => (b.previousUnits - b.currentUnits) - (a.previousUnits - a.currentUnits))

  const marketInsights = salesError || productsError
    ? ['Data pergerakan pasar belum dapat dimuat. Periksa koneksi database dan jalankan migrasi brand jika belum diterapkan.']
    : sortedBrands.length === 0
      ? ['Belum ada transaksi valid dalam 90 hari terakhir. Insight akan terbentuk otomatis setelah penjualan tercatat.']
      : [
          currentUnits === previousUnits
            ? `Penjualan 30 hari terakhir stabil di ${currentUnits} unit dibanding 30 hari sebelumnya.`
            : `Penjualan ${currentUnits > previousUnits ? 'naik' : 'turun'} ${Math.round(Math.abs(currentUnits - previousUnits) / Math.max(previousUnits, 1) * 100)}%: ${currentUnits} unit dalam 30 hari terakhir dibanding ${previousUnits} unit pada periode sebelumnya.`,
          `Brand terlaris 90 hari terakhir adalah ${sortedBrands[0].name} dengan ${sortedBrands[0].units} unit terjual.`,
          growthBrands.length > 0
            ? `${growthBrands[0].name} menunjukkan momentum pertumbuhan tertinggi (${growthBrands[0].growth > 0.02 ? '+' : ''}${Math.round(growthBrands[0].growth * 100)}% dibanding 30 hari sebelumnya).`
            : decliningBrands.length > 0
              ? `${decliningBrands[0].name} turun dari ${decliningBrands[0].previousUnits} menjadi ${decliningBrands[0].currentUnits} unit; pertimbangkan evaluasi promosi atau stok.`
              : 'Belum ada perubahan signifikan pada penjualan brand dibanding periode sebelumnya.',
        ]

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl text-blanc">Dashboard</h1>
      <p className="mb-8 text-xs text-gris-clair md:mb-10">Selamat datang di panel admin ParFivra</p>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {stats.map((stat) => (
          <div key={stat.label} className="border border-or/10 bg-gris p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-widest text-gris-clair">{stat.label}</p>
              <stat.icon size={16} className={stat.color} />
            </div>
            <p className={`font-display text-3xl font-light ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <section className="mb-8 border border-or/15 bg-gris">
        <div className="flex items-center gap-3 border-b border-or/10 p-5">
          <Sparkles size={18} className="text-or" />
          <div>
            <h2 className="font-display text-lg text-blanc">Smart AI · Pergerakan Pasar</h2>
            <p className="mt-1 text-[10px] text-gris-clair">Insight otomatis dari penjualan 30 dan 90 hari terakhir · tidak termasuk pesanan batal</p>
          </div>
        </div>
        <div className="grid gap-3 p-5">
          {marketInsights.map((insight) => (
            <div key={insight} className="flex gap-3 text-xs leading-5 text-creme">
              <Activity size={15} className="mt-0.5 shrink-0 text-or" />
              <p>{insight}</p>
            </div>
          ))}
          {(salesError || productsError) && (
            <p role="alert" className="mt-1 text-xs text-red-300">
              {productsError
                ? 'Kolom brand belum tersedia. Jalankan supabase/add_product_brand_analytics.sql di Supabase.'
                : 'Data pesanan belum dapat dibaca. Coba muat ulang halaman atau periksa izin admin.'}
            </p>
          )}
        </div>
      </section>

      <section className="mb-8">
        <div className="mb-4">
          <h2 className="font-display text-lg text-blanc">Brand Paling Laris</h2>
          <p className="mt-1 text-[10px] text-gris-clair">Peringkat berdasarkan unit terjual selama 90 hari terakhir</p>
        </div>
        <div className="grid gap-4 xl:grid-cols-4">
          {rankedBrands.map(({ origin, brands }) => (
            <div key={origin} className="border border-or/10 bg-gris">
              <div className="border-b border-or/10 px-4 py-3">
                <h3 className={`text-xs font-semibold uppercase tracking-widest ${ORIGIN_DETAILS[origin].color}`}>
                  {ORIGIN_DETAILS[origin].label}
                </h3>
              </div>
              {brands.length ? (
                <ol className="divide-y divide-or/5">
                  {brands.map((brand, index) => (
                    <li key={`${brand.origin}-${brand.name}`} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-display text-sm text-or">{index + 1}.</span>
                        <span className="truncate text-xs text-creme">{brand.name}</span>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs text-blanc">{brand.units} unit</p>
                        <p className="mt-1 text-[10px] text-gris-clair">{formatPrice(brand.revenue)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="px-4 py-6 text-center text-xs text-gris-clair">Belum ada penjualan brand ini</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="overflow-hidden border border-or/10 bg-gris">
        <div className="border-b border-or/10 p-5">
          <h2 className="font-display text-lg text-blanc">Pesanan Terbaru</h2>
        </div>
        {recentOrdersError ? (
          <p role="alert" className="p-8 text-center text-sm text-red-300">Pesanan terbaru belum dapat dimuat.</p>
        ) : recentOrders && recentOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-or/10">
                  {['ID', 'Pelanggan', 'Total', 'Status', 'Tanggal'].map((heading) => (
                    <th key={heading} className="px-5 py-2.5 text-left text-[10px] uppercase tracking-widest text-gris-clair">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-or/5 transition-colors hover:bg-or/5">
                    <td className="px-5 py-3 font-mono text-[10px] text-gris-clair">{order.id.slice(0, 8)}...</td>
                    <td className="px-5 py-3 text-xs text-creme">{order.shipping_name || order.user_email || 'Tanpa nama'}</td>
                    <td className="px-5 py-3 font-display text-xs text-or">{formatPrice(order.total)}</td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-1 text-[10px] uppercase tracking-widest ${
                        order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                        order.status === 'processing' ? 'bg-[#f5f0e5] text-[#8b6a24]' :
                        order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        'bg-[#edf0f4] text-[#687181]'
                      }`}>{order.status}</span>
                    </td>
                    <td className="px-5 py-3 text-[10px] text-gris-clair">
                      {new Date(order.created_at).toLocaleDateString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-sm text-gris-clair">Belum ada pesanan</div>
        )}
      </div>
    </div>
  )
}
