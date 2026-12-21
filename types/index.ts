export interface Product {
  id: string
  name: string
  description: string
  price: number
  image_url: string
  image_urls?: string[] | null
  img?: string
  product_type: 'perfume' | 'clothing'
  brand_name: string
  brand_origin: 'international' | 'local' | 'own'
  audience?: 'men' | 'women' | 'unisex'
  category: string
  sizes?: string[] | null
  colors?: ProductColor[] | null
  stock: number
  is_featured: boolean
  accord: string
  size_ml: number
  created_at: string
}

export interface ProductColor {
  name: string
  hex: string
  image_urls: string[]
}

export interface CartItem {
  id: string
  product: Product
  quantity: number
  selectedSize?: string
  selectedColor?: string
}

export interface Order {
  id: string
  user_id: string
  items: CartItem[]
  total: number
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  customer_name: string
  customer_phone: string
  customer_address: string
  created_at: string
}

export interface User {
  id: string
  email: string
  full_name: string
  role: 'customer' | 'admin'
  created_at: string
}
