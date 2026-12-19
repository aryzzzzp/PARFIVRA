'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase'
import { isAuthSessionMissing } from '@/lib/auth-errors'

export default function WishlistToggle({
  productId,
  returnTo,
  onSavedChange,
}: {
  productId: string
  returnTo: string
  onSavedChange?: (saved: boolean) => void
}) {
  const [userId, setUserId] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [ready, setReady] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()

  useEffect(() => {
    let active = true
    const loadSavedState = async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError && !isAuthSessionMissing(authError)) {
        console.error('Gagal memeriksa sesi wishlist:', authError.message)
        if (active) {
          setLoadError('Status akun belum dapat diperiksa. Coba muat ulang halaman.')
          setReady(true)
        }
        return
      }

      if (!user) {
        if (active) setReady(true)
        return
      }

      if (active) setUserId(user.id)
      const { data, error } = await supabase
        .from('product_wishlists')
        .select('product_id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .maybeSingle()

      if (error) {
        console.error('Gagal memuat wishlist produk:', error.message)
        if (active) {
          setLoadError(
            error.code === 'PGRST205' || error.code === '42P01'
              ? 'Wishlist belum aktif. Jalankan migrasi add_product_wishlist.sql di Supabase.'
              : 'Status wishlist belum dapat dimuat. Coba muat ulang halaman.',
          )
        }
      } else if (active) {
        setSaved(Boolean(data))
      }
      if (active) setReady(true)
    }

    void loadSavedState()
    return () => {
      active = false
    }
  }, [productId, supabase])

  const toggleSaved = async () => {
    if (!userId) {
      router.push(`/auth/login?next=${encodeURIComponent(returnTo)}`)
      return
    }

    setSaving(true)
    const result = saved
      ? await supabase
          .from('product_wishlists')
          .delete()
          .eq('user_id', userId)
          .eq('product_id', productId)
      : await supabase
          .from('product_wishlists')
          .insert({ user_id: userId, product_id: productId })

    if (result.error) {
      console.error('Gagal memperbarui wishlist produk:', result.error.message)
      toast.error(
        result.error.code === 'PGRST205' || result.error.code === '42P01'
          ? 'Wishlist belum aktif. Jalankan migrasi add_product_wishlist.sql di Supabase.'
          : 'Wishlist belum dapat diperbarui. Coba lagi.',
      )
      setSaving(false)
      return
    }

    const nextSaved = !saved
    setSaved(nextSaved)
    onSavedChange?.(nextSaved)
    setLoadError('')
    setSaving(false)
    toast.success(nextSaved ? 'Produk disimpan ke wishlist.' : 'Produk dihapus dari wishlist.')
  }

  return (
    <div className="shop-wishlist-control">
      <button
        type="button"
        aria-label={saved ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
        aria-pressed={saved}
        disabled={!ready || saving}
        onClick={toggleSaved}
      >
        <Heart size={16} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
        <span>{saving ? 'Menyimpan…' : saved ? 'Tersimpan' : 'Simpan'}</span>
      </button>
      {loadError && <p role="alert">{loadError}</p>}
    </div>
  )
}
