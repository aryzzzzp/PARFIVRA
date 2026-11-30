import { Product } from '@/types'

const COMMON_CLOTHING_SIZE = /^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|ONE SIZE|FREE SIZE|\d{2,3})$/i

export function getProductSizes(product: Pick<Product, 'sizes' | 'description'>): string[] {
  const savedSizes = product.sizes?.map((size) => size.trim()).filter(Boolean) || []
  if (savedSizes.length) return [...new Set(savedSizes)]

  const sizeList = product.description?.match(
    /(?:available\s+sizes|ukuran(?:\s+tersedia)?|pilihan\s+ukuran)\s*:?\s*([^\r\n.]+)/i,
  )?.[1]

  if (!sizeList) return []

  return [...new Set(
    sizeList
      .split(/[,/|]/)
      .map((size) => size.trim().toUpperCase())
      .filter((size) => COMMON_CLOTHING_SIZE.test(size)),
  )]
}
