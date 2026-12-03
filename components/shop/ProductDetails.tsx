'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, MessageCircle, ShoppingBag } from 'lucide-react'
import toast from 'react-hot-toast'
import { Product } from '@/types'
import { useCartStore } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'
import { getProductSizes } from '@/lib/product-sizes'

export default function ProductDetails({ product }: { product: Product }) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const addItem = useCartStore((state) => state.addItem)
  const colors = product.colors || []
  const activeVariant = colors.find((color) => color.name === selectedColor)
  const productImages = Array.from(new Set([
    ...(activeVariant?.image_urls?.length ? activeVariant.image_urls : (product.image_urls || [])),
    product.image_url || product.img,
  ].filter((image): image is string => Boolean(image))))
  const selectedImage = productImages[activeImageIndex]
  const isClothing = product.product_type === 'clothing'
  const sizes = getProductSizes(product)
  const outOfStock = product.stock <= 0
  const needsSize = isClothing && !selectedSize
  const collectionAudience = isClothing && product.audience ? `&audience=${product.audience}` : ''
  const collectionHref = `/shop/catalog?type=${product.product_type}${collectionAudience}`
  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || '6282247484376'

  const addToCart = (goToCart = false) => {
    if (needsSize) {
      toast.error('Pilih ukuran terlebih dahulu.')
      return
    }

    if (!addItem(isClothing ? { ...product, sizes } : product, selectedSize || undefined, selectedColor || undefined)) {
      toast.error(outOfStock ? 'Produk sedang habis.' : 'Stok produk tidak mencukupi.')
      return
    }

    toast.success(`${product.name}${selectedSize ? ` · ukuran ${selectedSize}` : ''}${selectedColor ? ` · warna ${selectedColor}` : ''} ditambahkan ke keranjang.`)
    if (goToCart) window.location.assign('/shop/cart')
  }

  const askOnWhatsApp = () => {
    if (needsSize) {
      toast.error('Pilih ukuran terlebih dahulu.')
      return
    }

    const label = isClothing ? 'Pakaian Clotch' : 'Parfum Parfivra'
    const size = selectedSize ? ` · Ukuran ${selectedSize}` : ''
    const color = selectedColor ? ` · Warna ${selectedColor}` : ''
    const message = `Halo Parfivra × Clotch, saya ingin memesan *${label}: ${product.name}${size}${color}* seharga ${formatPrice(product.price)}. Apakah masih tersedia?`
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 pt-28 text-creme md:px-12 md:pt-36">
      <Link href={collectionHref} className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gris-clair transition-colors hover:text-or">
        <ArrowLeft size={14} /> Kembali ke koleksi
      </Link>

      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        <section aria-label={`Foto ${product.name}`}>
          <div className="relative aspect-[4/5] overflow-hidden border border-white/10 bg-[#111113]">
            {selectedImage ? (
              <Image src={selectedImage} alt={product.name} fill priority unoptimized sizes="(min-width: 768px) 50vw, 100vw" className="object-contain" />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-6xl text-or/50">PF</div>
            )}
            {productImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Foto sebelumnya"
                  onClick={() => setActiveImageIndex((index) => (index - 1 + productImages.length) % productImages.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 border border-white/20 bg-noir/80 p-3 text-creme transition-colors hover:border-or hover:text-or"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Foto berikutnya"
                  onClick={() => setActiveImageIndex((index) => (index + 1) % productImages.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 border border-white/20 bg-noir/80 p-3 text-creme transition-colors hover:border-or hover:text-or"
                >
                  <ChevronRight size={18} />
                </button>
                <span className="absolute bottom-3 right-3 bg-noir/80 px-3 py-1.5 text-xs text-creme">
                  {activeImageIndex + 1} / {productImages.length}
                </span>
              </>
            )}
          </div>
          {productImages.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {productImages.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  aria-label={`Lihat foto ${index + 1}`}
                  aria-pressed={activeImageIndex === index}
                  onClick={() => setActiveImageIndex(index)}
                  className={`relative aspect-square overflow-hidden border ${activeImageIndex === index ? 'border-or' : 'border-white/10'}`}
                >
                  <Image src={image} alt="" fill unoptimized sizes="100px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col">
          <p className="text-[10px] uppercase tracking-[0.22em] text-or">
            {isClothing ? 'CLOTCH · PAKAIAN' : 'PARFIVRA · PARFUM'} / {product.category}{isClothing ? ` / ${product.audience === 'men' ? 'FOR HIM' : product.audience === 'women' ? 'FOR HER' : 'UNISEX'}` : ''}
          </p>
          <h1 className="mt-4 font-display text-4xl font-light leading-tight text-creme md:text-5xl">{product.name}</h1>
          <p className="mt-5 font-display text-2xl text-or">{formatPrice(product.price)}</p>
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-gris-clair">
            {product.description || (isClothing ? 'Pakaian esensial Clotch.' : 'Parfum pilihan Parfivra.')}
          </p>

          {!isClothing && (
            <div className="mt-6 border-y border-white/10 py-4 text-sm text-gris-clair">
              <span className="text-creme">Ukuran parfum</span>
              <span className="ml-3">{product.size_ml} ml</span>
              {product.accord && <span className="ml-3 text-or">· {product.accord}</span>}
            </div>
          )}

          {isClothing && (
            <div className="mt-8 space-y-7">
              {colors.length > 0 && (
                <fieldset>
                  <legend className="mb-3 text-xs uppercase tracking-[0.16em] text-creme">
                    Pilih warna{selectedColor ? ` · ${selectedColor}` : ''}
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {colors.map((color) => (
                      <button
                        key={color.name}
                        type="button"
                        aria-label={`Pilih warna ${color.name}`}
                        aria-pressed={selectedColor === color.name}
                        onClick={() => {
                          setSelectedColor(color.name)
                          setActiveImageIndex(0)
                        }}
                        title={color.name}
                        className={`h-10 w-10 rounded-full border-2 p-1 transition-transform hover:scale-105 ${selectedColor === color.name ? 'border-or ring-2 ring-or/30' : 'border-white/30'}`}
                      >
                        <span
                          className="block h-full w-full rounded-full border border-black/20"
                          style={{ backgroundColor: color.hex }}
                        />
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
              <fieldset>
                <legend className="mb-3 text-xs uppercase tracking-[0.16em] text-creme">Pilih ukuran</legend>
                {sizes.length ? (
                  <div className="flex flex-wrap gap-2">
                    {sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={selectedSize === size}
                        onClick={() => setSelectedSize(size)}
                        className={`min-w-12 border px-4 py-3 text-sm transition-colors ${selectedSize === size ? 'border-or bg-or text-noir' : 'border-white/15 text-creme hover:border-or hover:text-or'}`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="border border-or/20 bg-white/[0.03] px-4 py-3 text-xs leading-5 text-gris-clair">
                    Pilihan ukuran belum tersedia. Silakan hubungi admin untuk memastikan ukuran produk.
                  </p>
                )}
                <p className="mt-3 text-xs text-gris-clair">
                  Stok tersedia: <span className={outOfStock ? 'text-red-400' : 'text-creme'}>{product.stock}</span>
                </p>
              </fieldset>
            </div>
          )}

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => addToCart()}
              disabled={outOfStock || (isClothing && !sizes.length)}
              className="inline-flex min-h-12 items-center justify-center gap-2 border border-or/60 px-5 text-xs uppercase tracking-[0.12em] text-creme transition-colors hover:bg-or hover:text-noir disabled:cursor-not-allowed disabled:border-white/10 disabled:text-gris-clair"
            >
              <ShoppingBag size={15} /> Tambah ke keranjang
            </button>
            <button
              type="button"
              onClick={() => addToCart(true)}
              disabled={outOfStock || (isClothing && !sizes.length)}
              className="min-h-12 bg-or px-5 text-xs uppercase tracking-[0.12em] text-noir transition-colors hover:bg-[#dfc27e] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-gris-clair"
            >
              Pesan sekarang
            </button>
          </div>
          <button
            type="button"
            onClick={askOnWhatsApp}
            disabled={isClothing && !sizes.length}
            className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 border border-[#25D366]/30 px-5 text-xs uppercase tracking-[0.12em] text-[#25D366] transition-colors hover:bg-[#25D366] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <MessageCircle size={15} /> Tanya / pesan via WhatsApp
          </button>
          <p className="mt-4 text-center text-[11px] leading-5 text-gris-clair">
            {selectedSize ? `Ukuran ${selectedSize} dipilih. ` : ''}Admin akan mengonfirmasi stok dan pengiriman pesanan Anda.
          </p>
        </section>
      </div>
    </main>
  )
}
