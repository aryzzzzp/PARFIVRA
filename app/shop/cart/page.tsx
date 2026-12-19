'use client'

import { useCartStore } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'
import { ArrowLeft, CreditCard, Heart, Landmark, MessageCircle, Minus, Plus, QrCode, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase'
import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import { isAuthSessionMissing } from '@/lib/auth-errors'
import type { CartItem } from '@/types'

type PaymentMethod = 'bank_transfer' | 'qris' | 'whatsapp'

const PAYMENT_METHODS: { id: PaymentMethod; label: string; detail: string; icon: typeof Landmark }[] = [
  { id: 'bank_transfer', label: 'Transfer bank', detail: 'Admin mengirim detail rekening setelah pesanan dikonfirmasi.', icon: Landmark },
  { id: 'qris', label: 'QRIS / e-wallet', detail: 'Admin mengirim instruksi pembayaran setelah pesanan dikonfirmasi.', icon: QrCode },
  { id: 'whatsapp', label: 'Konfirmasi WhatsApp', detail: 'Diskusikan ketersediaan dan cara pembayaran langsung dengan admin.', icon: MessageCircle },
]

export default function CartPage() {
  const { items, removeItem, updateQuantity, updateSize, total, clearCart } = useCartStore()
  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || '6282247484376'
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()

  const [form, setForm] = useState({
    shipping_name: '',
    shipping_phone: '',
    shipping_address: '',
  })
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer')
  const [loading, setLoading] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [wishlistSavingId, setWishlistSavingId] = useState<string | null>(null)
  const itemCount = items.reduce((count, item) => count + item.quantity, 0)
  const cartTotal = total()

  const moveToWishlist = async (item: CartItem) => {
    setWishlistSavingId(item.id)

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError && !isAuthSessionMissing(authError)) {
        console.error('Gagal memeriksa sesi akun untuk wishlist:', authError.message)
        toast.error('Akun belum dapat diperiksa. Coba lagi.')
        return
      }

      if (!user) {
        router.push(`/auth/login?next=${encodeURIComponent('/shop/cart')}`)
        return
      }

      const { error } = await supabase
        .from('product_wishlists')
        .upsert(
          { user_id: user.id, product_id: item.product.id },
          { onConflict: 'user_id,product_id' },
        )

      if (error) {
        console.error('Gagal memindahkan produk ke wishlist:', error.message)
        toast.error(
          error.code === 'PGRST205' || error.code === '42P01'
            ? 'Wishlist belum aktif. Jalankan migrasi add_product_wishlist.sql di Supabase.'
            : 'Produk belum dapat dipindahkan ke wishlist. Coba lagi.',
        )
        return
      }

      removeItem(item.id)
      toast.success('Produk dipindahkan ke wishlist.')
    } catch (error) {
      console.error('Gagal memindahkan produk ke wishlist:', error)
      toast.error('Wishlist belum dapat dijangkau. Periksa koneksi dan coba lagi.')
    } finally {
      setWishlistSavingId(null)
    }
  }

  const orderViaWA = async () => {
    if (!form.shipping_name.trim() || !form.shipping_phone.trim() || !form.shipping_address.trim()) {
      toast.error('Lengkapi data pengiriman dulu!')
      return
    }

    const quantitiesByProduct = items.reduce((quantities, item) => {
      quantities.set(item.product.id, (quantities.get(item.product.id) || 0) + item.quantity)
      return quantities
    }, new Map<string, number>())
    if (items.some((item) => item.product.stock <= 0 || (quantitiesByProduct.get(item.product.id) || 0) > item.product.stock)) {
      toast.error('Ada produk yang stoknya sudah tidak mencukupi. Perbarui keranjang terlebih dahulu.')
      return
    }

    if (items.some((item) => item.product.product_type === 'clothing' && !item.selectedSize)) {
      toast.error('Pilih ukuran pakaian sebelum melanjutkan pesanan.')
      return
    }

    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()

    const orderItems = items.map((item) => ({
      id: item.product.id,
      quantity: item.quantity,
      size: item.selectedSize || null,
      color: item.selectedColor || null,
    }))

    const { data: orderId, error } = await supabase.rpc('place_order', {
      p_items: orderItems,
      p_user_email: user?.email || null,
      p_shipping_name: form.shipping_name.trim(),
      p_shipping_phone: form.shipping_phone.trim(),
      p_shipping_address: form.shipping_address.trim(),
    })

    if (error) {
      console.error(error)
      toast.error(`Gagal menyimpan pesanan: ${error.message}`)
      setLoading(false)
      return
    }

    if (!orderId) {
      toast.error('Pesanan belum dapat dikonfirmasi. Silakan coba kembali.')
      setLoading(false)
      return
    }

    const lines = items.map(
      (i) => `• ${i.product.product_type === 'clothing' ? '[PAKAIAN]' : '[PARFUM]'} ${i.product.name}${i.selectedSize ? ` (Ukuran ${i.selectedSize})` : ''}${i.selectedColor ? ` (Warna ${i.selectedColor})` : ''}${i.product.product_type === 'perfume' ? ` (${i.product.size_ml}ml)` : ''} x${i.quantity} = ${formatPrice(i.product.price * i.quantity)}`
    )
    const paymentLabel = PAYMENT_METHODS.find((method) => method.id === paymentMethod)?.label || 'Transfer bank'
    const paymentInstructions = paymentMethod === 'bank_transfer'
      ? 'Mohon kirim detail rekening dan petunjuk transfer.'
      : paymentMethod === 'qris'
        ? 'Mohon kirim QRIS atau instruksi pembayaran e-wallet.'
        : 'Mohon konfirmasi ketersediaan produk dan langkah selanjutnya.'
    const msg = `Halo ParFivra! Saya ingin mengonfirmasi pesanan *${String(orderId).slice(0, 8).toUpperCase()}*:\n\n${lines.join('\n')}\n\n*Total: ${formatPrice(cartTotal)}*\n*Metode pembayaran: ${paymentLabel}*\n\nNama: ${form.shipping_name}\nNo HP: ${form.shipping_phone}\nAlamat: ${form.shipping_address}\n\n${paymentInstructions}\nMohon konfirmasi. Terima kasih!`

    toast.success('Pesanan tersimpan!')
    clearCart()
    setLoading(false)
    window.location.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="shop-clean cart-clean min-h-screen bg-white text-neutral-900">
      <main className="mx-auto w-full max-w-4xl px-4 pb-36 pt-6 sm:px-6 sm:pt-8">
        <header className="mx-auto mb-8 max-w-3xl sm:mb-12">
          <Link href="/shop/catalog" className="mb-5 inline-flex items-center gap-1.5 text-xs text-neutral-500 transition-colors hover:text-neutral-950">
            <ArrowLeft size={14} aria-hidden="true" />
            Lanjut berbelanja
          </Link>
          <h1 className="text-center text-xl font-semibold text-neutral-950 sm:text-2xl">Keranjang Saya</h1>
        </header>

        {items.length === 0 ? (
          <div className="py-24 text-center sm:py-32">
            <ShoppingBag size={40} className="mx-auto mb-5 text-neutral-400" aria-hidden="true" />
            <p className="mb-3 text-2xl font-medium text-neutral-900">Keranjang kosong</p>
            <p className="mb-7 text-sm text-neutral-500">Temukan parfum dan pakaian yang sesuai dengan gaya Anda.</p>
            <Link href="/shop/catalog" className="inline-flex items-center justify-center bg-neutral-950 px-6 py-3 text-sm text-white transition-colors hover:bg-neutral-700">
              Jelajahi Koleksi
            </Link>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <div className="divide-y divide-neutral-200">
              {items.map((item) => (
                <article key={item.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 py-5 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-x-6 sm:py-7">
                  <div className="relative aspect-[4/5] w-[72px] shrink-0 overflow-hidden bg-neutral-50 sm:w-24">
                    {(() => {
                      const variantImage = item.product.colors?.find((color) => color.name === item.selectedColor)?.image_urls[0]
                      const image = variantImage || item.product.image_urls?.[0] || item.product.image_url || item.product.img
                      return image ? (
                        <Image
                          src={image}
                          alt={`${item.product.name}${item.selectedColor ? ` warna ${item.selectedColor}` : ''}`}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 72px, 96px"
                          className="object-contain"
                        />
                      ) : (
                        <ShoppingBag size={22} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-neutral-300" aria-hidden="true" />
                      )
                    })()}
                  </div>

                  <div className="min-w-0 sm:flex sm:items-start sm:justify-between sm:gap-6">
                    <div className="min-w-0">
                      <h2 className="text-sm font-medium leading-5 text-neutral-900 sm:text-base">{item.product.name}</h2>
                      <p className="mt-1 text-xs leading-5 text-neutral-500">
                        {item.product.product_type === 'clothing'
                          ? `Pakaian · ${item.product.category}${item.selectedColor ? ` · ${item.selectedColor}` : ''}`
                          : `${item.product.accord || 'Parfum'} · ${item.product.size_ml}ml`}
                        {item.selectedSize ? ` · Ukuran ${item.selectedSize}` : ''}
                      </p>
                      {item.product.product_type === 'clothing' && (
                        item.product.sizes?.length
                          ? <label className="mt-2 flex items-center gap-2 text-xs text-neutral-600">
                              <span>Ukuran</span>
                              <select
                                value={item.selectedSize || ''}
                                onChange={(event) => {
                                  if (event.target.value && !updateSize(item.id, event.target.value)) {
                                    toast.error('Stok untuk ukuran yang dipilih tidak mencukupi.')
                                  }
                                }}
                                className="rounded border border-neutral-300 bg-white px-2 py-1 text-neutral-900 focus:border-neutral-700 focus:outline-none"
                                aria-label={`Pilih ukuran ${item.product.name}`}
                              >
                                <option value="" disabled>Pilih</option>
                                {item.product.sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                              </select>
                            </label>
                          : <Link href={`/shop/product/${encodeURIComponent(item.product.id)}`} className="mt-2 inline-block text-xs text-red-700 underline">Atur ukuran produk</Link>
                      )}
                      <p className="mt-2 text-sm font-semibold text-neutral-900">{formatPrice(item.product.price)}</p>
                    </div>

                    <div className="col-start-2 mt-4 flex flex-wrap items-center justify-between gap-3 sm:col-start-auto sm:mt-0 sm:h-full sm:min-w-[220px] sm:flex-col sm:items-end sm:justify-between">
                      <div className="flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => void moveToWishlist(item)}
                          disabled={wishlistSavingId === item.id}
                          className="inline-flex items-center gap-1.5 text-neutral-600 underline-offset-2 transition-colors hover:text-neutral-950 hover:underline disabled:opacity-50"
                        >
                          <Heart size={13} aria-hidden="true" />
                          {wishlistSavingId === item.id ? 'Menyimpan…' : 'Pindahkan ke Wishlist'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Hapus ${item.product.name}${item.selectedSize ? ` ukuran ${item.selectedSize}` : ''}`}
                          className="text-neutral-600 underline-offset-2 transition-colors hover:text-red-700 hover:underline"
                        >
                          Hapus
                        </button>
                      </div>
                      <div className="flex items-center gap-3 rounded border border-neutral-300 px-2 py-1 text-neutral-900">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          aria-label={`Kurangi jumlah ${item.product.name}`}
                          className="text-neutral-500 transition-colors hover:text-neutral-950"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-5 text-center text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          disabled={items.filter((cartItem) => cartItem.product.id === item.product.id).reduce((quantity, cartItem) => quantity + cartItem.quantity, 0) >= item.product.stock}
                          aria-label={`Tambah jumlah ${item.product.name}`}
                          className="text-neutral-500 transition-colors hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-7 grid grid-cols-1 divide-y divide-neutral-200 bg-neutral-50 px-4 sm:grid-cols-2 sm:divide-x sm:divide-y-0 sm:px-2">
              <div className="flex items-center justify-center gap-3 py-4 text-center">
                <CreditCard size={17} className="text-neutral-500" aria-hidden="true" />
                <span className="text-xs text-neutral-600">Konfirmasi pembayaran via admin</span>
              </div>
              <div className="flex items-center justify-center gap-3 py-4 text-center">
                <ShieldCheck size={17} className="text-neutral-500" aria-hidden="true" />
                <span className="text-xs text-neutral-600">Data pengiriman untuk pesanan Anda</span>
              </div>
            </div>

            <button type="button" onClick={clearCart} className="mt-5 text-xs text-neutral-500 underline-offset-2 transition-colors hover:text-red-700 hover:underline">
              Kosongkan keranjang
            </button>
          </div>
        )}
      </main>

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
            <div>
              <p className="text-[11px] text-neutral-500">Total Harga ({itemCount})</p>
              <p className="text-base font-semibold text-neutral-950 sm:text-lg">{formatPrice(cartTotal)}</p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="min-w-32 bg-neutral-950 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
            >
              Checkout
            </button>
          </div>
        </div>
      )}

      {checkoutOpen && items.length > 0 && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCheckoutOpen(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setCheckoutOpen(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-checkout-title"
            tabIndex={-1}
            className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white p-5 text-neutral-900 shadow-2xl sm:rounded-xl sm:p-7"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-500">Langkah terakhir</p>
                <h2 id="cart-checkout-title" className="mt-1 text-xl font-semibold">Rincian Checkout</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                aria-label="Tutup checkout"
                className="rounded-full p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-6 max-h-32 space-y-2 overflow-y-auto border-y border-neutral-200 py-3">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 text-xs">
                  <span className="min-w-0 text-neutral-600">
                    {item.product.name}
                    {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                    {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                    {' '}x{item.quantity}
                  </span>
                  <span className="shrink-0 text-neutral-900">{formatPrice(item.product.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between gap-4 pt-2 text-sm font-semibold">
                <span>Total</span>
                <span>{formatPrice(cartTotal)}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500">Data pengiriman</h3>
              <label className="block">
                <span className="sr-only">Nama lengkap</span>
                <input
                  type="text"
                  placeholder="Nama Lengkap"
                  autoComplete="name"
                  value={form.shipping_name}
                  onChange={(event) => setForm({ ...form, shipping_name: event.target.value })}
                  className="w-full border border-neutral-300 bg-white px-3 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-700 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="sr-only">Nomor WhatsApp</span>
                <input
                  type="tel"
                  placeholder="No. WhatsApp"
                  autoComplete="tel"
                  value={form.shipping_phone}
                  onChange={(event) => setForm({ ...form, shipping_phone: event.target.value })}
                  className="w-full border border-neutral-300 bg-white px-3 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-700 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="sr-only">Alamat lengkap</span>
                <textarea
                  placeholder="Alamat Lengkap"
                  rows={3}
                  autoComplete="street-address"
                  value={form.shipping_address}
                  onChange={(event) => setForm({ ...form, shipping_address: event.target.value })}
                  className="w-full resize-none border border-neutral-300 bg-white px-3 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-700 focus:outline-none"
                />
              </label>
            </div>

            <fieldset className="mt-6 space-y-3 border-t border-neutral-200 pt-5">
              <legend className="text-[10px] font-medium uppercase tracking-[0.18em] text-neutral-500">Metode pembayaran</legend>
              <div className="space-y-2">
                {PAYMENT_METHODS.map(({ id, label, detail, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    aria-pressed={paymentMethod === id}
                    className={`flex w-full items-start gap-3 border p-3 text-left transition-colors ${paymentMethod === id ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-500'}`}
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center ${paymentMethod === id ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-500'}`}><Icon size={15} /></span>
                    <span className="min-w-0">
                      <span className="block text-xs font-medium text-neutral-900">{label}</span>
                      <span className="mt-1 block text-[10px] leading-4 text-neutral-500">{detail}</span>
                    </span>
                    <span className={`ml-auto mt-2 h-3 w-3 shrink-0 rounded-full border ${paymentMethod === id ? 'border-neutral-900 bg-neutral-900 ring-2 ring-neutral-900/15' : 'border-neutral-400'}`} />
                  </button>
                ))}
              </div>
              <p className="text-[10px] leading-4 text-neutral-500">Pembayaran dikonfirmasi manual oleh admin melalui WhatsApp. Tidak ada pembayaran otomatis yang diproses di situs ini.</p>
            </fieldset>

            <button
              type="button"
              onClick={orderViaWA}
              disabled={loading}
              className="mt-6 flex w-full items-center justify-center gap-3 bg-neutral-950 py-4 text-sm font-medium text-white transition-colors hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MessageCircle size={16} />
              {loading ? 'Menyimpan pesanan…' : 'Konfirmasi via WhatsApp'}
            </button>
            <p className="mt-3 text-center text-[10px] leading-relaxed text-neutral-500">Admin kami akan mengonfirmasi ketersediaan produk dan detail pengiriman.</p>
          </section>
        </div>
      )}
    </div>
  )
}
