'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ShoppingBag, MessageCircle } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Product } from '@/types'
import { useCartStore } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'

export default function ProductCard({
  product,
  compact = false,
  catalogTile = false,
}: {
  product: Product
  compact?: boolean
  catalogTile?: boolean
}) {
  const cardRef = useRef<HTMLElement>(null)
  const imageTouchStartX = useRef<number | null>(null)
  const ignoreTouchClick = useRef(false)
  const [isVisible, setIsVisible] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const addItem = useCartStore((s) => s.addItem)
  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || '6282247484376'
  const productImages = Array.from(new Set([
    ...(product.image_urls || []),
    product.image_url || product.img,
  ].filter((image): image is string => Boolean(image))))
  const productImage = productImages[activeImageIndex] || productImages[0]
  const imageCount = Math.max(productImages.length, 1)
  const hasImageGallery = product.product_type === 'clothing' && productImages.length > 1
  const outOfStock = product.stock <= 0

  const handleAdd = () => {
    if (addItem(product)) toast.success(`${product.name} ditambahkan ke keranjang`)
    else toast.error(`Stok ${product.name} tidak mencukupi.`)
  }

  const handleImageSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const startX = imageTouchStartX.current
    imageTouchStartX.current = null
    if (startX === null || productImages.length < 2) return

    const swipeDistance = event.clientX - startX
    if (Math.abs(swipeDistance) < 45) return

    ignoreTouchClick.current = true
    window.setTimeout(() => { ignoreTouchClick.current = false }, 250)
    setActiveImageIndex((index) => (
      swipeDistance < 0
        ? (index + 1) % productImages.length
        : (index - 1 + productImages.length) % productImages.length
    ))
  }

  const productLabel = product.product_type === 'clothing' ? 'Pakaian Clotch' : 'Parfum Parfivra'
  const audienceLabel = product.product_type === 'clothing'
    ? product.audience === 'men' ? 'FOR HIM' : product.audience === 'women' ? 'FOR HER' : 'UNISEX'
    : ''
  const waMessage = `Halo Parfivra × Clotch, saya tertarik dengan *${productLabel}: ${product.name}* (${product.description || 'koleksi pilihan'}) seharga ${formatPrice(product.price)}. Apakah masih tersedia?`
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(waMessage)}`
  const detailHref = `/shop/product/${encodeURIComponent(product.id)}`

  useEffect(() => {
    const card = cardRef.current
    if (!card) return

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -32px' })

    observer.observe(card)
    return () => observer.disconnect()
  }, [])

  return <article ref={cardRef} className={`card-product product-reveal group relative ${catalogTile ? 'catalog-product-tile' : ''} ${isVisible ? 'product-reveal-visible' : ''} ${compact ? 'p-4' : 'p-6'}`}>
    <div className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-or transition-transform duration-300 group-hover:scale-x-100" />
    {!catalogTile && (
      <div className="mb-3 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em]"><span className="product-kind-badge">{product.product_type === 'clothing' ? 'CLOTCH · PAKAIAN' : 'PARFIVRA · PARFUM'}<span className="product-category-label"> / {product.category}{audienceLabel ? ` · ${audienceLabel}` : ''}</span></span><span className={outOfStock ? 'text-red-400' : 'text-gris-clair'}>{outOfStock ? 'Habis' : `${product.stock} stok`}</span></div>
    )}
    <div
      className={`relative mb-4 w-full overflow-hidden bg-noir/50 ${compact ? 'aspect-square' : 'aspect-[3/4]'}`}
      onPointerDown={(event) => {
        imageTouchStartX.current = event.clientX
      }}
      onPointerUp={handleImageSwipe}
      onPointerCancel={() => { imageTouchStartX.current = null }}
      onDragStart={(event) => event.preventDefault()}
      onClickCapture={(event) => {
        if (!ignoreTouchClick.current) return
        event.preventDefault()
        event.stopPropagation()
        ignoreTouchClick.current = false
      }}
    >
      <Link href={detailHref} aria-label={`Lihat detail ${product.name}`} draggable={false} className="absolute inset-0 z-0">
        <div
          className="shop-image-track"
          style={{
            width: `${imageCount * 100}%`,
            transform: `translateX(-${activeImageIndex * (100 / imageCount)}%)`,
          }}
        >
          {productImages.length > 0 ? productImages.map((image, index) => (
            <div key={image} className="shop-image-slide" style={{ flex: `0 0 ${100 / imageCount}%` }}>
              <Image
                src={image}
                alt={index === activeImageIndex ? product.name : ''}
                fill
                draggable={false}
                unoptimized
                sizes={compact ? '(min-width: 1024px) 18vw, (min-width: 640px) 40vw, 90vw' : '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw'}
                className="product-card-image"
              />
            </div>
          )) : (
            <div className="shop-image-slide flex items-center justify-center" style={{ flex: '0 0 100%' }}>
              <svg viewBox="0 0 100 160" width="58" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="42" y="12" width="16" height="5" rx="2" fill="#C9A84C" opacity=".7" /><rect x="45" y="6" width="10" height="8" rx="3" fill="#A88A3A" /><rect x="20" y="17" width="60" height="135" rx="8" fill="#2A2A35" /><rect x="20" y="17" width="60" height="6" rx="3" fill="#C9A84C" opacity=".5" /><text x="50" y="92" fontFamily="serif" fontSize="7" fill="#C9A84C" textAnchor="middle" letterSpacing="3">PF</text></svg>
            </div>
          )}
        </div>
      </Link>
      {hasImageGallery && !catalogTile && (
        <span aria-live="polite" className="pointer-events-none absolute bottom-2 right-2 z-10 bg-noir/75 px-2 py-1 text-[10px] text-creme">
          {activeImageIndex + 1} / {productImages.length}
        </span>
      )}
    </div>
    <h3 className={`${compact ? 'text-lg' : 'text-xl'} font-display text-blanc`}><Link href={detailHref} className="transition-colors hover:text-or">{product.name}</Link></h3>
    {!catalogTile && <p className="mt-1 h-8 overflow-hidden text-xs leading-4 text-gris-clair">{product.description || (product.product_type === 'clothing' ? 'Pakaian esensial Clotch.' : 'Parfum pilihan Parfivra.')}</p>}
    <p className="mb-3 mt-2 font-display text-lg text-or">{formatPrice(product.price)}</p>
    {!catalogTile && <div className="flex gap-2">
      {product.product_type === 'clothing' ? (
        <Link href={detailHref} className="flex flex-1 items-center justify-center gap-2 border border-or/30 py-2 text-[10px] uppercase tracking-widest text-creme transition-all duration-300 hover:border-or hover:bg-or hover:text-noir">
          Pilih ukuran
        </Link>
      ) : (
        <button onClick={handleAdd} disabled={outOfStock} className="flex flex-1 items-center justify-center gap-2 border border-or/30 py-2 text-[10px] uppercase tracking-widest text-creme transition-all duration-300 hover:border-or hover:bg-or hover:text-noir disabled:cursor-not-allowed disabled:border-white/10 disabled:text-gris-clair disabled:hover:bg-transparent"><ShoppingBag size={12} />{outOfStock ? 'Habis' : 'Tambah'}</button>
      )}
      <a href={waLink} target="_blank" rel="noopener noreferrer" aria-label={`Tanya ${product.name} lewat WhatsApp`} className="flex items-center justify-center border border-[#25D366]/40 px-3 text-[#25D366] transition-all duration-300 hover:bg-[#25D366] hover:text-white"><MessageCircle size={14} /></a>
    </div>}
  </article>
}
