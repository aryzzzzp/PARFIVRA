'use client'

import Link from 'next/link'
import { useMemo, useState, useEffect } from 'react'
import { ShoppingBag, Menu, X, LogOut, Search, UserRound, ChevronLeft } from 'lucide-react'
import { useCartStore } from '@/hooks/useCart'
import { createClient } from '@/lib/supabase'
import toast from 'react-hot-toast'

export default function Navbar({
  variant = 'dark',
  mobileBackHref = '/',
  mobileBackLabel = 'Beranda',
}: {
  variant?: 'dark' | 'light'
  mobileBackHref?: string
  mobileBackLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const [collectionOpen, setCollectionOpen] = useState(false)
  const [mobileCollectionOpen, setMobileCollectionOpen] = useState(false)
  const [user, setUser] = useState<{ email: string; role?: string } | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [hasMounted, setHasMounted] = useState(false)
  const count = useCartStore((s) => s.count())
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let active = true
    let profileRequest = 0

    const setUserWithProfile = async (authUser: { id: string; email?: string } | null) => {
      const currentRequest = ++profileRequest
      if (!authUser) {
        if (active && currentRequest === profileRequest) setUser(null)
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single()

      if (!active || currentRequest !== profileRequest) return
      setUser({
        email: authUser.email ?? '',
        role: profile?.role,
      })
    }

    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        if (active) await setUserWithProfile(data.session?.user ?? null)
      } catch (error) {
        console.error('Gagal memuat sesi Supabase:', error)
        if (active) {
          setUser(null)
          toast.error('Layanan login sedang tidak dapat dijangkau. Coba lagi beberapa saat.', {
            id: 'supabase-auth-unavailable',
          })
        }
      }
    }

    void loadSession()

    const { data: listener } = supabase.auth.onAuthStateChange((_, session) => {
      window.setTimeout(() => {
        if (active) {
          void setUserWithProfile(session?.user ?? null).catch((error: unknown) => {
            console.error('Gagal memuat profil sesi Supabase:', error)
          })
        }
      }, 0)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

  useEffect(() => {
    setHasMounted(true)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        console.error('Gagal keluar dari akun:', error.message)
        toast.error('Tidak dapat keluar dari akun. Coba lagi.')
        return
      }
      window.location.replace('/')
    } catch (error) {
      console.error('Gagal keluar dari akun:', error)
      toast.error('Tidak dapat keluar dari akun. Periksa koneksi dan coba lagi.')
    }
  }

  const isLight = variant === 'light'
  const navBackground = isLight
    ? 'bg-[#f8f5ef]/95 backdrop-blur-md border-b border-[#17352f]/10'
    : scrolled ? 'bg-noir/95 backdrop-blur-md border-b border-or/10' : 'bg-transparent'
  const mainText = isLight ? 'text-[#17352f]' : 'text-creme'
  const mutedText = isLight ? 'text-[#365249]' : 'text-gris-clair'
  const hoverText = isLight ? 'hover:text-[#a87532]' : 'hover:text-or'

  return (
    <nav
      className={`atelier-nav fixed top-0 w-full z-50 transition-all duration-300 ${navBackground} ${isLight ? 'shop-nav' : ''}`}
      onMouseLeave={() => setCollectionOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setCollectionOpen(false)
      }}
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        {isLight && (
          <>
            <Link href="/" aria-label="Kembali ke beranda" className="shop-nav-home">
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Beranda</span>
            </Link>
            <Link href={mobileBackHref} aria-label={`Kembali ke ${mobileBackLabel.toLocaleLowerCase('id')}`} className="shop-mobile-back md:hidden">
              <ChevronLeft size={22} aria-hidden="true" />
              <span>{mobileBackLabel}</span>
            </Link>
          </>
        )}
        {/* Logo */}
        <Link href="/" aria-label="Parfivra × Clotch, beranda" className={`atelier-brand font-display text-2xl font-light tracking-[0.2em] uppercase ${isLight ? 'text-[#17352f]' : 'text-or'}`}>
          <span>Parfivra</span><small className={isLight ? 'text-[#8b6a45]' : 'text-gris-clair'}>× Clotch · Wear the Essence</small>
        </Link>

        {/* Desktop links */}
        <ul className={`hidden md:flex gap-10 list-none ${isLight ? 'shop-desktop-links' : ''}`}>
          {[
            { label: 'Home', href: '/' },
            { label: 'Collection', href: '/shop/catalog', menu: true },
            { label: 'About', href: '/about' },
            { label: 'Journal', href: '/#philosophy' },
            { label: 'Contact', href: '/#contact' },
          ].map((l) => (
            <li key={l.href}>
              {'menu' in l ? (
                <button
                  type="button"
                  className={`atelier-nav-menu-trigger ${mutedText} ${hoverText} text-xs tracking-[0.2em] uppercase transition-colors ${collectionOpen ? 'is-active' : ''}`}
                  aria-expanded={collectionOpen}
                  aria-controls="atelier-mega-menu"
                  onMouseEnter={() => setCollectionOpen(true)}
                  onFocus={() => setCollectionOpen(true)}
                  onClick={() => setCollectionOpen(true)}
                >
                  {l.label}<span aria-hidden="true">⌄</span>
                </button>
              ) : (
                <Link href={l.href} className={`${mutedText} ${hoverText} text-xs tracking-[0.2em] uppercase transition-colors`}>
                  {l.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        {/* Right icons */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              {/* Hanya tampil kalau admin */}
              {user.role === 'admin' && (
                <Link href="/admin" className={`hidden md:block text-xs ${mutedText} ${hoverText} transition-colors tracking-widest uppercase`}>
                  Dashboard
                </Link>
              )}
              {!isLight && (
                <Link href="/account" aria-label="Akun saya" title="Akun saya" className={`hidden md:block ${mutedText} ${hoverText} transition-colors`}>
                  <UserRound size={16} />
                </Link>
              )}
              <button onClick={logout} className={`hidden md:block ${mutedText} ${hoverText} transition-colors`}>
                <LogOut size={16} />
              </button>
            </>
          ) : (
            !isLight && (
              <Link href="/account" aria-label="Akun saya" title="Akun saya" className={`hidden md:block ${mutedText} ${hoverText} transition-colors`}>
                <UserRound size={16} />
              </Link>
            )
          )}

          {!isLight && (
            <Link href="/shop/catalog" aria-label="Cari koleksi" title="Cari koleksi" className={`hidden md:block ${mainText} ${hoverText} transition-colors`}>
              <Search size={16} />
            </Link>
          )}

          <Link href="/shop/cart" className={`relative ${mainText} ${hoverText} transition-colors`}>
            <ShoppingBag size={20} />
            {hasMounted && count > 0 && (
              <span className="absolute -top-2 -right-2 bg-or text-noir text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {count}
              </span>
            )}
          </Link>

          {isLight ? (
            <Link href="/account" aria-label="Akun saya" title="Akun saya" className="shop-account-link">
              <UserRound size={19} />
            </Link>
          ) : (
            <button className={`md:hidden ${mainText}`} aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          )}
        </div>
      </div>

      {collectionOpen && (
        <>
          <button
            type="button"
            className="atelier-mega-backdrop"
            aria-label="Tutup menu koleksi"
            onClick={() => setCollectionOpen(false)}
          />
          <div
            id="atelier-mega-menu"
            className="atelier-mega-menu"
            onMouseEnter={() => setCollectionOpen(true)}
          >
            <div className="atelier-mega-content">
              <div className="atelier-mega-heading">
                <div>
                  <p className="atelier-mega-kicker">PARFIVRA × CLOTCH · COLLECTION</p>
                  <h2>Pilih koleksi yang ingin dijelajahi.</h2>
                </div>
              </div>
              <div className="atelier-mega-feature-grid">
                <Link href="/shop/catalog?type=perfume" onClick={() => setCollectionOpen(false)} className="atelier-mega-feature atelier-mega-feature-perfume">
                  <span>01 · PARFIVRA FRAGRANCE</span><strong>Temukan aroma khas</strong><i>Jelajahi parfum ↗</i>
                </Link>
                <Link href="/shop/catalog?type=clothing" onClick={() => setCollectionOpen(false)} className="atelier-mega-feature atelier-mega-feature-clotch">
                  <span>02 · CLOTCH CLOTHING</span><strong>Lengkapi gaya harian</strong><i>Jelajahi pakaian ↗</i>
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Mobile menu */}
      {open && (
        <div className={`md:hidden ${isLight ? 'bg-[#f8f5ef] border-[#17352f]/10' : 'bg-noir/98 border-or/10'} border-t px-6 py-6 flex flex-col gap-6`}>
          <Link href="/" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Home</Link>
          <div>
            <button
              type="button"
              className={`flex w-full items-center justify-between text-left text-sm tracking-widest uppercase ${mutedText} ${hoverText}`}
              aria-expanded={mobileCollectionOpen}
              aria-controls="mobile-collection-options"
              onClick={() => setMobileCollectionOpen(!mobileCollectionOpen)}
            >
              Collection <span aria-hidden="true">{mobileCollectionOpen ? '−' : '+'}</span>
            </button>
            {mobileCollectionOpen && (
              <div id="mobile-collection-options" className="mt-4 flex flex-col gap-4 border-l border-or/30 pl-4">
                <Link href="/shop/catalog?type=perfume" className={`text-xs tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>
                  Parfum · Parfivra
                </Link>
                <Link href="/shop/catalog?type=clothing" className={`text-xs tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>
                  Pakaian · Clotch
                </Link>
              </div>
            )}
          </div>
          <Link href="/about" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>About</Link>
          <Link href="/#philosophy" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Journal</Link>
          <Link href="/#contact" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Contact</Link>
          <Link href="/shop/cart" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Keranjang ({count})</Link>
          {user ? (
            <>
              <Link href="/account" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Akun Saya</Link>
              {user.role === 'admin' && (
                <Link href="/admin" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Dashboard</Link>
              )}
              <button onClick={logout} className={`text-left text-sm tracking-widest uppercase ${mutedText} ${hoverText}`}>Keluar</button>
            </>
          ) : (
            <Link href="/account" className={`text-sm tracking-widest uppercase ${mutedText} ${hoverText}`} onClick={() => setOpen(false)}>Akun Saya</Link>
          )}
        </div>
      )}
    </nav>
  )
}
