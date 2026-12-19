'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CartItem, Product } from '@/types'

interface CartStore {
  items: CartItem[]
  addItem: (product: Product, selectedSize?: string, selectedColor?: string, quantity?: number) => boolean
  removeItem: (itemId: string) => void
  updateQuantity: (itemId: string, qty: number) => void
  updateSize: (itemId: string, size: string) => boolean
  clearCart: () => void
  total: () => number
  count: () => number
}

export const useCartStore = create<CartStore>()(persist((set, get) => ({
  items: [],
  addItem: (product, selectedSize, selectedColor, quantity = 1) => {
    if (product.stock <= 0) return false
    if (product.product_type === 'clothing' && !selectedSize) return false
    if (!Number.isInteger(quantity) || quantity < 1) return false

    const items = get().items
    const existing = items.find((item) =>
      item.product.id === product.id
      && item.selectedSize === selectedSize
      && item.selectedColor === selectedColor
    )
    const productQuantity = items
      .filter((item) => item.product.id === product.id)
      .reduce((quantity, item) => quantity + item.quantity, 0)
    if (productQuantity + quantity > product.stock) return false

    set({
      items: existing
        ? items.map((item) => item.id === existing.id ? { ...item, quantity: item.quantity + quantity, product } : item)
        : [...items, { id: crypto.randomUUID(), product, quantity, selectedSize, selectedColor }],
    })
    return true
  },
  removeItem: (itemId) => set({ items: get().items.filter((item) => item.id !== itemId) }),
  updateQuantity: (itemId, qty) => {
    if (qty <= 0) return get().removeItem(itemId)
    const items = get().items
    const item = items.find((cartItem) => cartItem.id === itemId)
    if (!item || item.product.stock <= 0) return get().removeItem(itemId)
    const otherVariantsQuantity = items
      .filter((cartItem) => cartItem.product.id === item.product.id && cartItem.id !== itemId)
      .reduce((quantity, cartItem) => quantity + cartItem.quantity, 0)
    const maxQuantity = Math.max(0, item.product.stock - otherVariantsQuantity)
    if (maxQuantity === 0) return get().removeItem(itemId)
    set({ items: items.map((cartItem) => cartItem.id === itemId ? { ...cartItem, quantity: Math.min(qty, maxQuantity) } : cartItem) })
  },
  updateSize: (itemId, size) => {
    const items = get().items
    const item = items.find((cartItem) => cartItem.id === itemId)
    if (!item || item.product.product_type !== 'clothing' || !item.product.sizes?.includes(size)) return false

    const existingVariant = items.find((cartItem) =>
      cartItem.id !== itemId
      && cartItem.product.id === item.product.id
      && cartItem.selectedColor === item.selectedColor
      && cartItem.selectedSize === size
    )
    if (existingVariant && existingVariant.quantity + item.quantity > item.product.stock) return false

    set({
      items: existingVariant
        ? items
          .filter((cartItem) => cartItem.id !== itemId)
          .map((cartItem) => cartItem.id === existingVariant.id
            ? { ...cartItem, quantity: cartItem.quantity + item.quantity }
            : cartItem)
        : items.map((cartItem) => cartItem.id === itemId ? { ...cartItem, selectedSize: size } : cartItem),
    })
    return true
  },
  clearCart: () => set({ items: [] }),
  total: () => get().items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
  count: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
}), { name: 'ParFivra-cart' }))

