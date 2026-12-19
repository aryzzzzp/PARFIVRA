'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Product } from '@/types'
import { useCartStore } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'
import { getProductSizes } from '@/lib/product-sizes'
import ProductCard from '@/components/shop/ProductCard'
import ProductReviews from '@/components/shop/ProductReviews'
import WishlistToggle from '@/components/account/WishlistToggle'

type IndonesiaRegion = { code: string; name: string }
type ShippingLocation = {
  province: IndonesiaRegion
  regency: IndonesiaRegion
  district: IndonesiaRegion
}

export default function ProductDetails({
  product,
  recommendations,
}: {
  product: Product
  recommendations: Product[]
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedColor, setSelectedColor] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [addedToCart, setAddedToCart] = useState(false)
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false)
  const [shippingDialogOpen, setShippingDialogOpen] = useState(false)
  const [regionSearch, setRegionSearch] = useState('')
  const [selectedProvince, setSelectedProvince] = useState<IndonesiaRegion | null>(null)
  const [selectedRegency, setSelectedRegency] = useState<IndonesiaRegion | null>(null)
  const [selectedDistrict, setSelectedDistrict] = useState<IndonesiaRegion | null>(null)
  const [regions, setRegions] = useState<IndonesiaRegion[]>([])
  const [regionsLoading, setRegionsLoading] = useState(false)
  const [regionsError, setRegionsError] = useState('')
  const [regionsReload, setRegionsReload] = useState(0)
  const [shippingLocation, setShippingLocation] = useState<ShippingLocation | null>(null)
  const imageTouchStartX = useRef<number | null>(null)
  const addItem = useCartStore((state) => state.addItem)
  const colors = product.colors || []
  const activeVariant = colors.find((color) => color.name === selectedColor)
  const productImages = Array.from(new Set([
    ...(activeVariant?.image_urls?.length ? activeVariant.image_urls : (product.image_urls || [])),
    product.image_url || product.img,
  ].filter((image): image is string => Boolean(image))))
  const selectedImage = productImages[activeImageIndex]
  const imageCount = Math.max(productImages.length, 1)
  const isClothing = product.product_type === 'clothing'
  const sizes = getProductSizes(product)
  const outOfStock = product.stock <= 0
  const needsSize = isClothing && !selectedSize
  const collectionAudience = isClothing && product.audience ? `&audience=${product.audience}` : ''
  const collectionHref = `/shop/catalog?type=${product.product_type}${collectionAudience}`
  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || '6282247484376'
  const regionLevel = !selectedProvince ? 'provinces' : selectedRegency ? 'districts' : 'regencies'
  const regionCode = selectedRegency?.code || selectedProvince?.code
  const filteredRegions = regions.filter((region) =>
    region.name.toLocaleLowerCase('id').includes(regionSearch.trim().toLocaleLowerCase('id')),
  )

  useEffect(() => {
    if (!shippingDialogOpen) return

    const controller = new AbortController()
    let active = true
    const loadRegions = async () => {
      setRegionsLoading(true)
      setRegionsError('')

      const params = new URLSearchParams({ level: regionLevel })
      if (regionCode) params.set('code', regionCode)

      try {
        const response = await fetch(`/api/indonesia-regions?${params}`, { signal: controller.signal })
        const result = await response.json() as { data?: IndonesiaRegion[]; error?: string }
        if (!response.ok) throw new Error(result.error || 'Gagal memuat daftar wilayah.')
        if (!Array.isArray(result.data)) throw new Error('Format data wilayah tidak valid.')
        if (active) setRegions(result.data)
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Gagal memuat daftar wilayah:', error)
        if (active) {
          setRegions([])
          setRegionsError('Daftar wilayah belum dapat dimuat. Periksa koneksi lalu coba lagi.')
        }
      } finally {
        if (active) setRegionsLoading(false)
      }
    }

    void loadRegions()
    return () => {
      active = false
      controller.abort()
    }
  }, [regionCode, regionLevel, regionsReload, shippingDialogOpen])

  useEffect(() => {
    if (!addedToCart && !sizeGuideOpen && !shippingDialogOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAddedToCart(false)
        setSizeGuideOpen(false)
        setShippingDialogOpen(false)
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [addedToCart, shippingDialogOpen, sizeGuideOpen])

  const addToCart = () => {
    if (needsSize) {
      toast.error('Pilih ukuran terlebih dahulu.')
      return
    }

    if (!addItem(
      isClothing ? { ...product, sizes } : product,
      selectedSize || undefined,
      selectedColor || undefined,
      quantity,
    )) {
      toast.error(outOfStock ? 'Produk sedang habis.' : 'Stok produk tidak mencukupi.')
      return
    }

    setAddedToCart(true)
  }

  const buyNow = () => {
    if (needsSize) {
      toast.error('Pilih ukuran terlebih dahulu.')
      return
    }

    if (!addItem(
      isClothing ? { ...product, sizes } : product,
      selectedSize || undefined,
      selectedColor || undefined,
      quantity,
    )) {
      toast.error(outOfStock ? 'Produk sedang habis.' : 'Stok produk tidak mencukupi.')
      return
    }

    window.location.assign('/shop/cart')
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

  const openShippingDialog = () => {
    setSelectedProvince(shippingLocation?.province || null)
    setSelectedRegency(shippingLocation?.regency || null)
    setSelectedDistrict(shippingLocation?.district || null)
    setRegionSearch('')
    setShippingDialogOpen(true)
  }

  const goBackRegion = () => {
    setRegionSearch('')
    if (selectedRegency) {
      setSelectedRegency(null)
      setSelectedDistrict(null)
      return
    }
    setSelectedProvince(null)
    setSelectedDistrict(null)
  }

  const selectRegion = (region: IndonesiaRegion) => {
    setRegionSearch('')
    if (!selectedProvince) {
      setSelectedProvince(region)
      setSelectedRegency(null)
      setSelectedDistrict(null)
      return
    }
    if (!selectedRegency) {
      setSelectedRegency(region)
      setSelectedDistrict(null)
      return
    }

    setSelectedDistrict(region)
    setShippingLocation({
      province: selectedProvince,
      regency: selectedRegency,
      district: region,
    })
    setShippingDialogOpen(false)
  }



  const handleImageSwipe = (event: PointerEvent<HTMLDivElement>) => {
    const startX = imageTouchStartX.current
    imageTouchStartX.current = null
    if (startX === null || productImages.length < 2) return

    const swipeDistance = event.clientX - startX
    if (Math.abs(swipeDistance) < 45) return
    setActiveImageIndex((index) => (
      swipeDistance < 0
        ? (index + 1) % productImages.length
        : (index - 1 + productImages.length) % productImages.length
    ))
  }

  return (
    <main className="shop-product-page">
      <div className="shop-product-container">
        <Link href={collectionHref} className="shop-back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke koleksi
        </Link>

        <div className="shop-product-layout">
          <section aria-label={`Foto ${product.name}`} className="shop-product-gallery">
            <div
              className="shop-main-image"
              onPointerDown={(event) => {
                imageTouchStartX.current = event.clientX
                if (event.pointerType === 'mouse') event.currentTarget.setPointerCapture(event.pointerId)
              }}
              onPointerUp={handleImageSwipe}
              onPointerCancel={() => { imageTouchStartX.current = null }}
              onDragStart={(event) => event.preventDefault()}
            >
              <div
                key={selectedColor || 'default'}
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
                      priority={index === activeImageIndex}
                      draggable={false}
                      unoptimized
                      sizes="(min-width: 768px) 55vw, 100vw"
                      className="shop-main-image-content"
                    />
                  </div>
                )) : (
                  <div className="shop-image-slide" style={{ flex: '0 0 100%' }}>
                    <div className="product-image-placeholder">PF</div>
                  </div>
                )}
              </div>
            </div>
            {productImages.length > 1 && (
              <div className="shop-thumbnail-row" aria-label="Pilih foto produk">
                {productImages.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    aria-label={`Lihat foto ${index + 1}`}
                    aria-pressed={activeImageIndex === index}
                    onClick={() => setActiveImageIndex(index)}
                    className={`shop-thumbnail ${activeImageIndex === index ? 'is-active' : ''}`}
                  >
                    <Image src={image} alt="" fill draggable={false} unoptimized sizes="90px" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="shop-product-info">
            <p className="shop-product-eyebrow">
              {isClothing ? 'CLOTCH · PAKAIAN' : 'PARFIVRA · PARFUM'} <span>/</span> {product.category}
            </p>
            <div className="shop-product-title-row">
              <h1>{product.name}</h1>
              <WishlistToggle productId={product.id} returnTo={`/shop/product/${encodeURIComponent(product.id)}`} />
            </div>
            <p className="shop-product-price">{formatPrice(product.price)}</p>
            <p className="shop-product-description">
              {product.description || (isClothing ? 'Pakaian esensial Clotch.' : 'Parfum pilihan Parfivra.')}
            </p>

            {isClothing && colors.length > 0 && (
              <fieldset className="shop-option-group">
                <legend>Warna{selectedColor ? ` · ${selectedColor}` : ''}</legend>
                <div className="shop-color-options">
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
                      className={`shop-color-option ${selectedColor === color.name ? 'is-active' : ''}`}
                    >
                      <span style={{ backgroundColor: color.hex }} />
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {isClothing ? (
              <fieldset className="shop-option-group">
                <div className="shop-size-heading">
                  <legend>Ukuran{selectedSize ? ` · ${selectedSize}` : ''}</legend>
                  <button type="button" className="shop-size-guide-link" onClick={() => setSizeGuideOpen(true)}>
                    <Ruler size={14} aria-hidden="true" /> Panduan ukuran
                  </button>
                </div>
                {sizes.length ? (
                  <div className="shop-size-options">
                    {sizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={selectedSize === size}
                        onClick={() => setSelectedSize(size)}
                        className={selectedSize === size ? 'is-active' : ''}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="shop-size-unavailable">Pilihan ukuran belum tersedia. Hubungi admin untuk memastikan ukuran produk.</p>
                )}
              </fieldset>
            ) : (
              <div className="shop-perfume-detail">
                <span>Ukuran parfum</span>
                <strong>{product.size_ml} ml{product.accord ? ` · ${product.accord}` : ''}</strong>
              </div>
            )}

            <div className="shop-stock-row">
              <span>Ketersediaan</span>
              <strong className={outOfStock ? 'is-out-of-stock' : ''}>{outOfStock ? 'Habis' : `${product.stock} tersedia`}</strong>
            </div>

            <div className="shop-quantity-row">
              <span>Jumlah</span>
              <div className="shop-quantity-control" aria-label="Atur jumlah produk">
                <button
                  type="button"
                  aria-label="Kurangi jumlah"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                >
                  <Minus size={16} />
                </button>
                <output aria-live="polite">{quantity}</output>
                <button
                  type="button"
                  aria-label="Tambah jumlah"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((current) => Math.min(product.stock, current + 1))}
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <div className="shop-action-buttons">
              <button type="button" onClick={addToCart} disabled={outOfStock || (isClothing && !sizes.length)}>
                <ShoppingBag size={17} aria-hidden="true" /> Tambah ke keranjang
              </button>
              <button type="button" className="shop-buy-button" onClick={buyNow} disabled={outOfStock || (isClothing && !sizes.length)}>Beli sekarang</button>
            </div>
            <p className="shop-order-note">Pastikan pilihan ukuran, warna, dan jumlah sudah sesuai sebelum checkout.</p>

            <section className="shop-shipping-card" aria-label="Informasi pengiriman">
              <div className="shop-shipping-heading">
                <MapPin size={16} aria-hidden="true" />
                <h2>Pengiriman</h2>
              </div>
              <div className="shop-shipping-row">
                <span>Dikirim ke</span>
                <button type="button" onClick={openShippingDialog}>
                  {shippingLocation
                    ? `${shippingLocation.district.name}, ${shippingLocation.regency.name}, ${shippingLocation.province.name}`
                    : 'Pilih area'} <ChevronRight size={15} />
                </button>
              </div>
              <div className="shop-shipping-row">
                <span>Perkiraan ongkir</span>
                <span>Cek saat konfirmasi</span>
              </div>
              <div className="shop-shipping-row">
                <span>Berat paket</span>
                <span>Dikonfirmasi admin</span>
              </div>
              <p>Estimasi pengiriman dan ongkir akan dikonfirmasi admin setelah alamat lengkap diterima.</p>
            </section>

            <button type="button" className="shop-whatsapp-button" onClick={askOnWhatsApp}>
              <MessageCircle size={17} aria-hidden="true" /> Tanya produk melalui WhatsApp
            </button>
          </section>
        </div>

        <ProductReviews productId={product.id} />

        {recommendations.length > 0 && (
          <section className="shop-recommendations">
            <div className="shop-recommendations-heading">
              <div>
                <p>DISCOVER MORE</p>
                <h2>Rekomendasi untukmu</h2>
              </div>
              <Link href={collectionHref}>Lihat semua <span aria-hidden="true">→</span></Link>
            </div>
            <div className="shop-recommendations-grid">
              {recommendations.map((item) => <ProductCard key={item.id} product={item} compact />)}
            </div>
          </section>
        )}
      </div>

      {addedToCart && (
        <div className="shop-dialog-backdrop">
          <button type="button" className="shop-dialog-dismiss" aria-label="Tutup notifikasi keranjang" onClick={() => setAddedToCart(false)} />
          <section className="shop-added-dialog" role="dialog" aria-modal="true" aria-labelledby="shop-added-title">
            <button type="button" className="shop-dialog-close" aria-label="Tutup" onClick={() => setAddedToCart(false)}><X size={20} /></button>
            <div className="shop-added-heading">
              <span><Check size={17} aria-hidden="true" /></span>
              <div>
                <p>BERHASIL DITAMBAHKAN</p>
                <h2 id="shop-added-title">Produk masuk ke keranjang</h2>
              </div>
            </div>
            <div className="shop-added-product">
              <div className="shop-added-image">
                {selectedImage && <Image src={selectedImage} alt="" fill unoptimized sizes="80px" />}
              </div>
              <div>
                <h3>{product.name}{selectedSize ? ` · ${selectedSize}` : ''}{selectedColor ? ` · ${selectedColor}` : ''}</h3>
                <p>{formatPrice(product.price)} · {quantity} item</p>
              </div>
              <Link href="/shop/cart" className="shop-added-cart-link">Lihat keranjang</Link>
            </div>
            {recommendations.length > 0 && (
              <div className="shop-added-recommendations">
                <h3>Mungkin kamu juga suka</h3>
                <div className="shop-added-recommendation-grid">
                  {recommendations.slice(0, 4).map((item) => (
                    <Link key={item.id} href={`/shop/product/${encodeURIComponent(item.id)}`} onClick={() => setAddedToCart(false)}>
                      <div className="shop-added-recommendation-image">
                        {(item.image_url || item.image_urls?.[0] || item.img) && (
                          <Image src={item.image_urls?.[0] || item.image_url || item.img || ''} alt="" fill unoptimized sizes="120px" />
                        )}
                      </div>
                      <p>{item.name}</p>
                      <span>{formatPrice(item.price)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <div className="shop-added-actions">
              <button type="button" onClick={() => setAddedToCart(false)}>Lanjut belanja</button>
              <Link href="/shop/cart">Checkout <span aria-hidden="true">→</span></Link>
            </div>
          </section>
        </div>
      )}

      {sizeGuideOpen && (
        <div className="shop-dialog-backdrop">
          <button type="button" className="shop-dialog-dismiss" aria-label="Tutup panduan ukuran" onClick={() => setSizeGuideOpen(false)} />
          <section className="shop-small-dialog" role="dialog" aria-modal="true" aria-labelledby="shop-size-guide-title">
            <button type="button" className="shop-dialog-close" aria-label="Tutup" onClick={() => setSizeGuideOpen(false)}><X size={20} /></button>
            <p className="shop-dialog-eyebrow">CLOTCH · FIT GUIDE</p>
            <h2 id="shop-size-guide-title">Panduan ukuran</h2>
            <p>Ukuran yang tersedia untuk produk ini:</p>
            {sizes.length > 0 ? (
              <div className="shop-size-guide-list">{sizes.map((size) => <span key={size}>{size}</span>)}</div>
            ) : <p className="shop-size-unavailable">Informasi ukuran belum tersedia.</p>}
            <p className="shop-size-guide-note">Detail ukuran dalam sentimeter belum dicantumkan untuk produk ini. Hubungi admin untuk bantuan memilih ukuran.</p>
            <button type="button" className="shop-size-guide-done" onClick={() => setSizeGuideOpen(false)}>Mengerti</button>
          </section>
        </div>
      )}

      {shippingDialogOpen && (
        <div className="shop-dialog-backdrop">
          <button type="button" className="shop-dialog-dismiss" aria-label="Tutup pilihan area" onClick={() => setShippingDialogOpen(false)} />
          <section className="shop-small-dialog shop-location-dialog" role="dialog" aria-modal="true" aria-labelledby="shop-location-title">
            <button type="button" className="shop-dialog-close" aria-label="Tutup" onClick={() => setShippingDialogOpen(false)}><X size={20} /></button>
            <p className="shop-dialog-eyebrow">PENGIRIMAN</p>
            <h2 id="shop-location-title">
              {!selectedProvince ? '1. Pilih Provinsi' : !selectedRegency ? '2. Pilih Kota/Kabupaten' : '3. Pilih Area'}
            </h2>
            {selectedProvince && (
              <p className="shop-region-context">
                {[selectedProvince.name, selectedRegency?.name].filter(Boolean).join(', ')}
              </p>
            )}
            {selectedProvince && (
              <button type="button" className="shop-location-back" onClick={goBackRegion}>
                <ChevronLeft size={16} aria-hidden="true" /> Kembali
              </button>
            )}
            <label className="shop-province-search">
              <SearchIcon />
              <input
                type="search"
                placeholder={`Cari ${!selectedProvince ? 'provinsi' : !selectedRegency ? 'kota atau kabupaten' : 'kecamatan'}`}
                value={regionSearch}
                onChange={(event) => setRegionSearch(event.target.value)}
                autoFocus
              />
            </label>
            <div className="shop-province-list" aria-live="polite">
              {regionsLoading ? (
                <p className="shop-region-loading">Memuat daftar wilayah...</p>
              ) : regionsError ? (
                <div className="shop-region-error" role="alert">
                  <p>{regionsError}</p>
                  <button type="button" onClick={() => setRegionsReload((current) => current + 1)}>Coba lagi</button>
                </div>
              ) : filteredRegions.length > 0 ? filteredRegions.map((region) => (
                <button
                  key={region.code}
                  type="button"
                  aria-pressed={region.code === selectedDistrict?.code}
                  onClick={() => selectRegion(region)}
                >
                  {region.name}<ChevronRight size={17} aria-hidden="true" />
                </button>
              )) : <p>{regionSearch ? 'Wilayah tidak ditemukan.' : 'Daftar wilayah kosong.'}</p>}
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

function SearchIcon() {
  return <Search size={17} aria-hidden="true" />
}
