import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import Link from 'next/link'
import { ArrowLeft, FileText, LayoutDashboard, Package, ShoppingBag, Users } from 'lucide-react'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?next=%2Fadmin')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/')

  const links = [
    { label: 'Ringkasan', href: '/admin', icon: LayoutDashboard },
    { label: 'Produk', href: '/admin/products', icon: Package },
    { label: 'Pesanan', href: '/admin/orders', icon: ShoppingBag },
    { label: 'Pelanggan', href: '/admin/users', icon: Users },
    { label: 'Konten situs', href: '/admin/content', icon: FileText },
  ]

  return (
    <div className="admin-shell min-h-screen bg-[#080809] text-[#f5edd8] md:flex">
      <aside className="w-full border-b border-[#29292d] bg-[#111113] md:flex md:min-h-screen md:w-52 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between border-b border-[#242426] px-5 py-5 md:block md:px-4 md:py-6">
          <Link href="/" className="font-display text-xl font-semibold tracking-[0.16em] text-[#8b6a24]">
            PARFIVRA
          </Link>
          <span className="rounded-full bg-[#f5f0e5] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8b6a24] md:mt-3 md:inline-flex">Office</span>
        </div>
        <div className="hidden px-4 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#77777f] md:block">Workspace</div>
        <nav aria-label="Navigasi admin" className="flex gap-1 overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:overflow-visible md:px-2 md:py-0">
          {links.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium text-[#a6a6ab] transition-colors hover:bg-white/5 hover:text-[#d1b56c] md:px-2 md:py-2 md:text-xs"
            >
              <Icon size={17} strokeWidth={1.8} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-[#242426] p-3 md:hidden">
          <Link href="/" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-[#a6a6ab] transition-colors hover:bg-white/5 hover:text-[#d1b56c]">
            <ArrowLeft size={15} />
            Kembali ke situs
          </Link>
        </div>
        <div className="hidden border-t border-[#242426] p-4 md:block">
          <div className="mb-3 truncate px-3 text-xs text-[#929299]" title={user.email || ''}>{user.email}</div>
          <Link href="/" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-[#a6a6ab] transition-colors hover:bg-white/5 hover:text-[#d1b56c]">
            <ArrowLeft size={15} />
            Kembali ke situs
          </Link>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="hidden h-14 items-center justify-between border-b border-[#29292d] bg-[#111113] px-7 md:flex">
          <div>
            <p className="text-[10px] text-[#929299]">ParFivra / Workspace</p>
            <p className="mt-0.5 text-xs font-semibold text-[#eee7d8]">Panel administrasi</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-[#a6a6ab]">Sesi admin aktif</span>
            <span className="ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#29241a] text-xs font-semibold text-[#d1b56c]">
              {(user.email?.[0] || 'A').toUpperCase()}
            </span>
          </div>
        </header>
        <div className="p-4 sm:p-6 md:px-7 md:pb-7 md:pt-8">{children}</div>
      </main>
    </div>
  )
}
