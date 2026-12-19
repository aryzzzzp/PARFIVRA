import { createServerSupabaseClient } from '@/lib/supabase-server'
import { formatPrice } from '@/lib/utils'
import { Package, ShoppingBag, Users } from 'lucide-react'

export default async function AdminDashboard() {
  const supabase = await createServerSupabaseClient()

  const [{ count: productCount }, { count: orderCount }, { count: userCount }] =
    await Promise.all([
      supabase.from('products').select('*', { count: 'exact', head: true }),
      supabase.from('orders').select('*', { count: 'exact', head: true }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
    ])

  const stats = [
    { label: 'Total Produk', value: productCount ?? 0, icon: Package, color: 'text-or' },
    { label: 'Total Pesanan', value: orderCount ?? 0, icon: ShoppingBag, color: 'text-green-400' },
    { label: 'Total Pengguna', value: userCount ?? 0, icon: Users, color: 'text-blue-400' },
  ]

  const { data: recentOrders } = await supabase
    .from('orders')
    .select('id, shipping_name, user_email, total, status, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl text-blanc">Dashboard</h1>
      <p className="mb-8 text-xs text-gris-clair md:mb-10">Selamat datang di panel admin ParFivra</p>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {stats.map((s) => (
          <div key={s.label} className="border border-or/10 bg-gris p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-widest text-gris-clair">{s.label}</p>
              <s.icon size={16} className={s.color} />
            </div>
            <p className={`font-display text-3xl font-light ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden border border-or/10 bg-gris">
        <div className="border-b border-or/10 p-5">
          <h2 className="font-display text-lg text-blanc">Pesanan Terbaru</h2>
        </div>
        {recentOrders && recentOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-or/10">
                  {['ID', 'Pelanggan', 'Total', 'Status', 'Tanggal'].map((h) => (
                    <th key={h} className="px-5 py-2.5 text-left text-[10px] uppercase tracking-widest text-gris-clair">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id} className="border-b border-or/5 hover:bg-or/5 transition-colors">
                    <td className="px-5 py-3 font-mono text-[10px] text-gris-clair">{o.id.slice(0, 8)}...</td>
                    <td className="px-5 py-3 text-xs text-creme">
                      {o.shipping_name || o.user_email || 'Tanpa nama'}
                    </td>
                    <td className="px-5 py-3 font-display text-xs text-or">{formatPrice(o.total)}</td>
                    <td className="px-5 py-3">
                      <span className={`text-[10px] tracking-widest uppercase px-2 py-1 ${
                        o.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                        o.status === 'processing' ? 'bg-[#f5f0e5] text-[#8b6a24]' :
                        o.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        'bg-[#edf0f4] text-[#687181]'
                      }`}>{o.status}</span>
                    </td>
                    <td className="px-5 py-3 text-[10px] text-gris-clair">
                      {new Date(o.created_at).toLocaleDateString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-gris-clair text-sm">Belum ada pesanan</div>
        )}
      </div>
    </div>
  )
}
