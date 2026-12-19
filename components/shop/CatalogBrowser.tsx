'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ListFilter, ListOrdered, Search, SlidersHorizontal, X } from 'lucide-react'
import ProductCard from '@/components/shop/ProductCard'
import { getProductSizes } from '@/lib/product-sizes'
import { Product } from '@/types'

type PriceRange = 'all' | 'under-130' | '130-250' | '250-370' | 'over-370'
type SortOrder = 'featured' | 'newest' | 'price-low' | 'price-high'

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: 'all', label: 'Semua harga' },
  { id: 'under-130', label: 'Di bawah Rp 130.000' },
  { id: '130-250', label: 'Rp 130.000 – 250.000' },
  { id: '250-370', label: 'Rp 250.000 – 370.000' },
  { id: 'over-370', label: 'Rp 370.000 +' },
]

function matchesPrice(price: number, range: PriceRange) {
  switch (range) {
    case 'under-130': return price < 130000
    case '130-250': return price >= 130000 && price < 250000
    case '250-370': return price >= 250000 && price < 370000
    case 'over-370': return price >= 370000
    default: return true
  }
}

export default function CatalogBrowser({
  products,
  productType,
  category,
  audience,
  categories,
}: {
  products: Product[]
  productType: Product['product_type'] | 'all'
  category: string
  audience: Product['audience'] | null
  categories: string[]
}) {
  const [query, setQuery] = useState('')
  const [priceRange, setPriceRange] = useState<PriceRange>('all')
  const [size, setSize] = useState('')
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [mobileSortOpen, setMobileSortOpen] = useState(false)
  const sizes = useMemo(
    () => [...new Set(products.flatMap((product) => getProductSizes(product)))].sort(),
    [products],
  )

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id')
    return products
      .filter((product) => {
        const matchesQuery = !normalizedQuery
          || `${product.name} ${product.category} ${product.description || ''}`.toLocaleLowerCase('id').includes(normalizedQuery)
        const matchesSize = !size || getProductSizes(product).includes(size)
        const matchesCategory = category === 'all' || product.category === category
        const matchesAudience = productType !== 'clothing' || !audience || product.audience === audience
        return matchesQuery
          && matchesPrice(product.price, priceRange)
          && matchesSize
          && matchesCategory
          && matchesAudience
          && (!inStockOnly || product.stock > 0)
      })
      .sort((a, b) => {
        if (sortOrder === 'price-low') return a.price - b.price
        if (sortOrder === 'price-high') return b.price - a.price
        if (sortOrder === 'newest') return Date.parse(b.created_at) - Date.parse(a.created_at)
        return Number(b.is_featured) - Number(a.is_featured)
          || Date.parse(b.created_at) - Date.parse(a.created_at)
      })
  }, [audience, category, inStockOnly, priceRange, productType, products, query, size, sortOrder])

  const catalogHref = (nextCategory: string, nextAudience: string, nextType = productType) => {
    const params = new URLSearchParams()
    if (nextType !== 'all') params.set('type', nextType)
    if (nextAudience) params.set('audience', nextAudience)
    if (nextCategory !== 'all') params.set('category', nextCategory)
    const queryString = params.toString()
    return `/shop/catalog${queryString ? `?${queryString}` : ''}`
  }

  return (
    <div className="catalog-browser">
      <div className="catalog-mobile-controls">
        <button type="button" onClick={() => setMobileFiltersOpen(true)}>
          <ListFilter size={16} aria-hidden="true" /> Filter
        </button>
        <button type="button" onClick={() => setMobileSortOpen((open) => !open)} aria-expanded={mobileSortOpen}>
          <ListOrdered size={16} aria-hidden="true" /> Urutan
        </button>
      </div>

      {mobileSortOpen && (
        <div className="catalog-mobile-sort">
          {([
            ['featured', 'Unggulan'],
            ['newest', 'Terbaru'],
            ['price-low', 'Harga terendah'],
            ['price-high', 'Harga tertinggi'],
          ] as const).map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={sortOrder === value}
              onClick={() => {
                setSortOrder(value)
                setMobileSortOpen(false)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {mobileFiltersOpen && (
        <button
          type="button"
          className="catalog-mobile-filter-backdrop"
          aria-label="Tutup filter"
          onClick={() => setMobileFiltersOpen(false)}
        />
      )}
      <aside className={`catalog-filter-panel ${mobileFiltersOpen ? 'is-mobile-open' : ''}`} aria-label="Filter produk">
        <div className="catalog-filter-mobile-heading">
          <strong>Filter</strong>
          <button type="button" aria-label="Tutup filter" onClick={() => setMobileFiltersOpen(false)}><X size={19} /></button>
        </div>
        <label className="catalog-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Cari produk</span>
          <input
            type="search"
            placeholder="Cari produk"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <fieldset className="catalog-filter-group">
          <legend>Kategori</legend>
          {categories.map((item) => {
            const value = item === 'Semua' ? 'all' : item
            return (
              <Link
                key={item}
                href={catalogHref(value, audience || '')}
                aria-current={category === value ? 'page' : undefined}
                className="catalog-filter-choice"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <span className={`catalog-filter-radio ${category === value ? 'is-selected' : ''}`} />
                <span>{item}</span>
              </Link>
            )
          })}
        </fieldset>

        <fieldset className="catalog-filter-group">
          <legend>Tipe produk</legend>
          {[
            { label: 'Semua produk', value: 'all' as const },
            { label: 'Parfum', value: 'perfume' as const },
            { label: 'Pakaian', value: 'clothing' as const },
          ].map((option) => (
            <Link
              key={option.value}
              href={catalogHref('all', '', option.value)}
              aria-current={productType === option.value ? 'page' : undefined}
              className="catalog-filter-choice"
              onClick={() => setMobileFiltersOpen(false)}
            >
              <span className={`catalog-filter-radio ${productType === option.value ? 'is-selected' : ''}`} />
              <span>{option.label}</span>
            </Link>
          ))}
        </fieldset>

        {productType === 'clothing' && (
          <fieldset className="catalog-filter-group">
            <legend>Untuk</legend>
            {[
              { label: 'Semua', value: '' },
              { label: 'Pria · Men', value: 'men' },
              { label: 'Wanita · Women', value: 'women' },
              { label: 'Unisex', value: 'unisex' },
            ].map((option) => (
              <Link
                key={option.label}
                href={catalogHref(category, option.value)}
                aria-current={(audience || '') === option.value ? 'page' : undefined}
                className="catalog-filter-choice"
                onClick={() => setMobileFiltersOpen(false)}
              >
                <span className={`catalog-filter-radio ${(audience || '') === option.value ? 'is-selected' : ''}`} />
                <span>{option.label}</span>
              </Link>
            ))}
          </fieldset>
        )}

        <fieldset className="catalog-filter-group">
          <legend>Harga</legend>
          {PRICE_RANGES.map((range) => (
            <label key={range.id} className="catalog-filter-choice">
              <input
                type="radio"
                name="catalog-price"
                checked={priceRange === range.id}
                onChange={() => setPriceRange(range.id)}
              />
              <span>{range.label}</span>
            </label>
          ))}
        </fieldset>

        {sizes.length > 0 && (
          <fieldset className="catalog-filter-group">
            <legend>Ukuran</legend>
            <div className="catalog-size-filters">
              {sizes.map((item) => (
                <button
                  type="button"
                  key={item}
                  aria-pressed={size === item}
                  className={size === item ? 'is-selected' : ''}
                  onClick={() => setSize((current) => current === item ? '' : item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <label className="catalog-filter-choice catalog-stock-choice">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => setInStockOnly(event.target.checked)}
          />
          <span>Ada stok</span>
        </label>
      </aside>

      <section className="catalog-browser-results" aria-live="polite">
        <div className="catalog-toolbar">
          <p><SlidersHorizontal size={15} aria-hidden="true" /> {filteredProducts.length} produk</p>
          <label>
            <span>Urutkan</span>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as SortOrder)}>
              <option value="featured">Unggulan</option>
              <option value="newest">Terbaru</option>
              <option value="price-low">Harga terendah</option>
              <option value="price-high">Harga tertinggi</option>
            </select>
          </label>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="catalog-product-grid">
            {filteredProducts.map((product) => <ProductCard key={product.id} product={product} compact catalogTile />)}
          </div>
        ) : (
          <div className="catalog-filter-empty">
            <h3>Produk tidak ditemukan</h3>
            <p>Coba ubah kata pencarian atau filter yang dipilih.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setPriceRange('all')
                setSize('')
                setInStockOnly(false)
              }}
            >
              Hapus semua filter
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
