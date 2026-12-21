'use client'

import { useCallback, useMemo, useState, useEffect } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase'
import { Product } from '@/types'
import { formatPrice } from '@/lib/utils'
import { getProductSizes } from '@/lib/product-sizes'
import { Plus, Pencil, Trash2, X, Upload } from 'lucide-react'
import toast from 'react-hot-toast'

type ProductForm = Omit<Product, 'id' | 'created_at' | 'img'> & { image_urls: string[] }

const EMPTY: ProductForm = {
  name: '',
  description: '',
  price: 0,
  image_url: '',
  image_urls: [],
  product_type: 'perfume',
  brand_name: 'Parfivra',
  brand_origin: 'own',
  audience: 'unisex',
  category: 'Floral',
  sizes: [],
  colors: [],
  stock: 0,
  is_featured: false,
  accord: '',
  size_ml: 50,
}

export default function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(EMPTY)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const supabase = useMemo(() => createClient(), [])

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      toast.error(`Produk tidak dapat dimuat: ${error.message}`)
      return
    }

    setProducts((data || []) as Product[])
  }, [supabase])

  useEffect(() => { load() }, [load])

  const openNew = () => { setEditing(null); setForm({ ...EMPTY }); setModal(true) }
  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      name: p.name ?? '', description: p.description ?? '', price: p.price ?? 0,
      product_type: p.product_type ?? 'perfume',
      brand_name: p.brand_name ?? (p.product_type === 'clothing' ? 'Clotch' : 'Parfivra'),
      brand_origin: p.brand_origin ?? 'own',
      audience: p.audience ?? 'unisex',
      image_url: p.image_url ?? '', image_urls: p.image_urls?.length ? [...p.image_urls] : (p.image_url ? [p.image_url] : []),
      category: p.category ?? 'Floral', sizes: getProductSizes(p), stock: p.stock ?? 0,
      colors: (p.colors || []).map((color) => ({
        name: color.name || '',
        hex: color.hex || '#000000',
        image_urls: [...(color.image_urls || [])],
      })),
      is_featured: p.is_featured ?? false, accord: p.accord ?? '', size_ml: p.size_ml ?? 50,
    })
    setModal(true)
  }

  const uploadImages = async (files: FileList | null) => {
    if (!files?.length) return
    const selectedFiles = Array.from(files)
    if (selectedFiles.some((file) => !file.type.startsWith('image/'))) {
      return toast.error('Pilih file gambar (JPG, PNG, WEBP, atau GIF).')
    }
    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      return toast.error('Ukuran setiap gambar maksimal 5 MB.')
    }

    setUploading(true)
    try {
      for (const file of selectedFiles) {
        const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `products/${crypto.randomUUID()}.${extension}`
        const { error } = await supabase.storage.from('site-assets').upload(path, file, {
          cacheControl: '3600',
          contentType: file.type,
        })
        if (error) {
          toast.error(`Gagal mengunggah gambar: ${error.message}`)
          return
        }

        const { data } = supabase.storage.from('site-assets').getPublicUrl(path)
        setForm((current) => {
          const image_urls = [...new Set([...(current.image_urls || []), data.publicUrl])]
          return { ...current, image_urls, image_url: current.image_url || data.publicUrl }
        })
      }
      toast.success('Gambar berhasil diunggah.')
    } finally {
      setUploading(false)
    }
  }

  const removeImage = (imageUrl: string) => {
    setForm((current) => {
      const image_urls = current.image_urls.filter((url) => url !== imageUrl)
      return { ...current, image_urls, image_url: image_urls[0] || '' }
    })
  }

  const uploadVariantImages = async (colorIndex: number, files: FileList | null) => {
    if (!files?.length) return
    const selectedFiles = Array.from(files)
    if (selectedFiles.some((file) => !file.type.startsWith('image/'))) {
      return toast.error('Pilih file gambar (JPG, PNG, WEBP, atau GIF).')
    }
    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024)) {
      return toast.error('Ukuran setiap gambar maksimal 5 MB.')
    }

    setUploading(true)
    try {
      for (const file of selectedFiles) {
        const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `products/${crypto.randomUUID()}.${extension}`
        const { error } = await supabase.storage.from('site-assets').upload(path, file, {
          cacheControl: '3600',
          contentType: file.type,
        })
        if (error) {
          toast.error(`Gagal mengunggah gambar warna: ${error.message}`)
          return
        }
        const { data } = supabase.storage.from('site-assets').getPublicUrl(path)
        setForm((current) => ({
          ...current,
          image_urls: [...new Set([...(current.image_urls || []), data.publicUrl])],
          image_url: current.image_url || data.publicUrl,
          colors: (current.colors || []).map((color, index) =>
            index === colorIndex
              ? { ...color, image_urls: [...new Set([...color.image_urls, data.publicUrl])] }
              : color
          ),
        }))
      }
      toast.success('Foto warna berhasil diunggah.')
    } finally {
      setUploading(false)
    }
  }

  const removeVariantImage = (colorIndex: number, imageUrl: string) => {
    setForm((current) => ({
      ...current,
      colors: (current.colors || []).map((color, index) =>
        index === colorIndex
          ? { ...color, image_urls: color.image_urls.filter((url) => url !== imageUrl) }
          : color
      ),
    }))
  }

  const save = async () => {
    const payload = {
      ...form,
      name: form.name.trim(),
      brand_name: form.brand_name.trim(),
      description: form.description.trim() || null,
      accord: form.accord.trim() || null,
      audience: form.product_type === 'clothing' ? form.audience ?? 'unisex' : 'unisex',
      image_url: form.image_url.trim() || null,
      image_urls: form.image_urls,
      sizes: [...new Set((form.sizes || []).map((size) => size.trim()).filter(Boolean))],
      colors: form.product_type === 'clothing'
        ? (form.colors || [])
          .map((color) => ({
            name: color.name.trim(),
            hex: color.hex || '#000000',
            image_urls: [...new Set(color.image_urls || [])],
          }))
          .filter((color) => color.name)
        : [],
    }

    if (!payload.name) return toast.error('Nama produk wajib diisi.')
    if (!payload.brand_name) return toast.error('Nama brand wajib diisi.')
    if (payload.product_type === 'clothing' && payload.sizes.length === 0) {
      return toast.error('Masukkan minimal satu ukuran pakaian, misalnya S, M, L, XL.')
    }
    if (!Number.isFinite(payload.price) || payload.price < 0) return toast.error('Harga harus berupa angka nol atau lebih.')
    if (!Number.isInteger(payload.stock) || payload.stock < 0) return toast.error('Stok harus berupa bilangan bulat nol atau lebih.')
    if (!Number.isInteger(payload.size_ml) || payload.size_ml <= 0) return toast.error('Ukuran harus berupa bilangan bulat lebih dari nol.')

    setLoading(true)
    try {
      const { error } = editing
        ? await supabase.from('products').update(payload).eq('id', editing.id)
        : await supabase.from('products').insert(payload)

      if (error) {
        toast.error(`Gagal ${editing ? 'memperbarui' : 'menambahkan'} produk: ${error.message}`)
        return
      }

      toast.success(editing ? 'Produk diperbarui!' : 'Produk ditambahkan!')
      setModal(false)
      await load()
    } finally {
      setLoading(false)
    }
  }

  const del = async (id: string) => {
    if (!confirm('Hapus produk ini?')) return
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .delete()
        .eq('id', id)
        .select('id')

      if (error) {
        toast.error(`Gagal menghapus produk: ${error.message}`)
        return
      }
      if (!data?.length) {
        toast.error('Produk tidak terhapus. Pastikan akun ini memiliki akses admin.')
        return
      }

      setProducts((current) => current.filter((product) => product.id !== id))
      toast.success('Produk dihapus')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl text-blanc">Produk</h1>
          <p className="text-sm text-gris-clair mt-1">Kelola parfum Parfivra dan pakaian Clotch</p>
        </div>
        <button onClick={openNew} className="btn-gold flex items-center gap-2">
          <Plus size={14} /> Tambah Produk
        </button>
      </div>

      <div className="bg-gris border border-or/10 overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-or/10">
              {['Nama', 'Brand', 'Asal brand', 'Jenis', 'Audiens', 'Kategori', 'Detail', 'Stok', 'Harga', 'Unggulan', 'Aksi'].map((h) => (
                <th key={h} className="text-left px-6 py-3 text-[10px] tracking-widest uppercase text-gris-clair whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <tr><td colSpan={11} className="px-6 py-16 text-center text-gris-clair text-sm">Belum ada produk. Klik &quot;Tambah Produk&quot; untuk mulai.</td></tr>
            ) : products.map((p) => (
              <tr key={p.id} className="border-b border-or/5 hover:bg-or/5 transition-colors">
                <td className="px-6 py-4 font-display text-blanc">{p.name}</td>
                <td className="px-6 py-4 text-xs text-creme">{p.brand_name}</td>
                <td className="px-6 py-4 text-xs text-gris-clair">
                  {p.brand_origin === 'international' ? 'Internasional' : p.brand_origin === 'local' ? 'Lokal' : 'Brand sendiri'}
                </td>
                <td className="px-6 py-4 text-xs uppercase tracking-wider text-or">{p.product_type === 'clothing' ? 'Pakaian' : 'Parfum'}</td>
                <td className="px-6 py-4 text-xs uppercase tracking-wider text-gris-clair">{p.product_type === 'clothing' ? p.audience === 'men' ? 'Pria' : p.audience === 'women' ? 'Wanita' : 'Unisex' : '—'}</td>
                <td className="px-6 py-4 text-xs text-gris-clair">{p.category}</td>
                <td className="px-6 py-4 text-xs text-gris-clair">{p.product_type === 'clothing' ? 'Ukuran pakaian' : p.accord}</td>
                <td className="px-6 py-4 text-sm text-creme">{p.stock}</td>
                <td className="px-6 py-4 text-or font-display">{formatPrice(p.price)}</td>
                <td className="px-6 py-4">
                  <span className={`text-[10px] uppercase tracking-widest px-2 py-0.5 ${p.is_featured ? 'bg-or/20 text-or' : 'text-gris-clair'}`}>
                    {p.is_featured ? 'Ya' : '-'}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-3">
                    <button onClick={() => openEdit(p)} className="text-gris-clair hover:text-or transition-colors"><Pencil size={14} /></button>
                    <button onClick={() => del(p.id)} disabled={loading} aria-label={`Hapus ${p.name}`} className="text-gris-clair hover:text-red-400 transition-colors disabled:opacity-50"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setModal(false)}>
          <div className="bg-gris w-full max-w-lg p-8 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-display text-xl text-blanc">{editing ? 'Edit Produk' : 'Tambah Produk'}</h2>
              <button onClick={() => setModal(false)} className="text-gris-clair hover:text-or"><X size={18} /></button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Jenis Produk</label>
                <select
                  value={form.product_type}
                  onChange={(e) => {
                    const productType = e.target.value as Product['product_type']
                    setForm({
                      ...form,
                      product_type: productType,
                      brand_name: form.brand_name === 'Parfivra' || form.brand_name === 'Clotch'
                        ? productType === 'clothing' ? 'Clotch' : 'Parfivra'
                        : form.brand_name,
                      audience: productType === 'clothing' ? form.audience ?? 'unisex' : 'unisex',
                      category: productType === 'clothing' ? 'Atasan' : 'Floral',
                    })
                  }}
                  className="input-dark"
                >
                  <option value="perfume">Parfum — Parfivra</option>
                  <option value="clothing">Pakaian — Clotch</option>
                </select>
              </div>
              {form.product_type === 'clothing' && <div>
                <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Koleksi untuk</label>
                <select
                  value={form.audience ?? 'unisex'}
                  onChange={(event) => setForm({
                    ...form,
                    audience: event.target.value as Product['audience'],
                  })}
                  className="input-dark"
                >
                  <option value="men">Pria — For Him</option>
                  <option value="women">Wanita — For Her</option>
                  <option value="unisex">Unisex — Untuk semua</option>
                </select>
                <p className="mt-1 text-[10px] text-gris-clair">Produk tampil di tab sesuai audiens yang dipilih.</p>
              </div>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Nama Brand</label>
                  <input
                    type="text"
                    value={form.brand_name}
                    onChange={(event) => setForm({ ...form, brand_name: event.target.value })}
                    className="input-dark"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Asal Brand</label>
                  <select
                    value={form.brand_origin}
                    onChange={(event) => setForm({ ...form, brand_origin: event.target.value as Product['brand_origin'] })}
                    className="input-dark"
                  >
                    <option value="international">Brand luar / internasional</option>
                    <option value="local">Brand lokal</option>
                    <option value="own">Brand sendiri</option>
                  </select>
                </div>
              </div>
              {[
                { label: 'Nama Produk', key: 'name', type: 'text' },
                ...(form.product_type === 'perfume' ? [{ label: 'Accord (mis: Rose · Jasmine)', key: 'accord', type: 'text' }] : []),
              ].map((f) => (
                <div key={f.key}>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">{f.label}</label>
                  <input type={f.type} value={form[f.key as keyof Pick<ProductForm, 'name' | 'accord' | 'image_url'>]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="input-dark" />
                </div>
              ))}

              <div>
                <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Gambar Produk</label>
                <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-or/30 px-4 py-5 text-xs text-gris-clair transition-colors hover:border-or hover:text-or">
                  <Upload size={16} />
                  <span>{uploading ? 'Mengunggah gambar...' : 'Pilih satu atau beberapa gambar'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={(event) => { void uploadImages(event.target.files); event.target.value = '' }} disabled={loading || uploading} className="sr-only" />
                </label>
                <p className="mt-1.5 text-xs text-gris-clair">Gambar pertama menjadi gambar utama. JPG, PNG, WEBP, atau GIF hingga 5 MB per gambar.</p>
                {form.image_urls.length > 0 && <div className="mt-3 grid grid-cols-3 gap-2">
                  {form.image_urls.map((imageUrl, index) => (
                    <div key={imageUrl} className="relative">
                      <div className="relative h-28">
                        <Image src={imageUrl} alt={`Pratinjau gambar produk ${index + 1}`} fill unoptimized sizes="(max-width: 640px) 30vw, 150px" className="object-cover" />
                      </div>
                      {index === 0 && <span className="absolute bottom-1 left-1 bg-noir/80 px-1.5 py-0.5 text-[9px] uppercase text-creme">Utama</span>}
                      <button type="button" onClick={() => removeImage(imageUrl)} aria-label={`Hapus gambar ${index + 1}`} className="absolute right-1 top-1 bg-noir/80 p-1 text-creme hover:text-red-400">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Harga (Rp)</label>
                  <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} className="input-dark" />
                </div>
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Stok</label>
                  <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: +e.target.value })} className="input-dark" />
                </div>
              </div>

              <div className={`grid ${form.product_type === 'perfume' ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                {form.product_type === 'perfume' && (
                  <div>
                    <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Ukuran (ml)</label>
                    <input type="number" value={form.size_ml} onChange={(e) => setForm({ ...form, size_ml: +e.target.value })} className="input-dark" />
                  </div>
                )}
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Kategori</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-dark">
                    {(form.product_type === 'perfume'
                      ? ['Floral', 'Woody', 'Oriental', 'Fresh', 'Gourmand']
                      : ['Atasan', 'Bawahan', 'Outerwear', 'Aksesori']
                    ).map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {form.product_type === 'clothing' && (
                <div>
                  <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Ukuran tersedia</label>
                  <input
                    type="text"
                    value={(form.sizes || []).join(', ')}
                    onChange={(event) => setForm({
                      ...form,
                      sizes: event.target.value.split(',').map((size) => size.trim()).filter(Boolean),
                    })}
                    placeholder="Contoh: S, M, L, XL"
                    className="input-dark"
                  />
                  <p className="mt-1 text-[10px] text-gris-clair">Pisahkan ukuran dengan koma. Pembeli akan memilih ukuran di halaman produk.</p>
                </div>
              )}

              {form.product_type === 'clothing' && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-[10px] tracking-widest uppercase text-gris-clair">Pilihan warna</label>
                    <button
                      type="button"
                      onClick={() => setForm((current) => ({
                        ...current,
                        colors: [...(current.colors || []), { name: '', hex: '#000000', image_urls: [] }],
                      }))}
                      className="inline-flex items-center gap-1 text-xs text-or hover:text-creme"
                    >
                      <Plus size={13} /> Tambah warna
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(form.colors || []).map((color, colorIndex) => (
                      <div key={colorIndex} className="border border-or/10 p-3">
                        <div className="grid grid-cols-[52px_1fr_32px] gap-2">
                          <input
                            type="color"
                            value={color.hex}
                            onChange={(event) => setForm((current) => ({
                              ...current,
                              colors: (current.colors || []).map((item, index) =>
                                index === colorIndex ? { ...item, hex: event.target.value } : item
                              ),
                            }))}
                            className="h-10 w-full cursor-pointer border border-or/20 bg-noir p-1"
                            aria-label={`Pilih kode warna ${color.name || colorIndex + 1}`}
                          />
                          <input
                            type="text"
                            value={color.name}
                            onChange={(event) => setForm((current) => ({
                              ...current,
                              colors: (current.colors || []).map((item, index) =>
                                index === colorIndex ? { ...item, name: event.target.value } : item
                              ),
                            }))}
                            placeholder="Nama warna, mis. Hitam"
                            className="input-dark"
                          />
                          <button
                            type="button"
                            onClick={() => setForm((current) => ({
                              ...current,
                              colors: (current.colors || []).filter((_, index) => index !== colorIndex),
                            }))}
                            aria-label={`Hapus warna ${color.name || colorIndex + 1}`}
                            className="text-gris-clair hover:text-red-400"
                          >
                            <X size={15} />
                          </button>
                        </div>
                        <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 border border-dashed border-or/20 px-3 py-2 text-[11px] text-gris-clair hover:border-or hover:text-or">
                          <Upload size={13} />
                          Unggah foto untuk {color.name.trim() || 'warna ini'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            multiple
                            onChange={(event) => { void uploadVariantImages(colorIndex, event.target.files); event.target.value = '' }}
                            disabled={loading || uploading}
                            className="sr-only"
                          />
                        </label>
                        {color.image_urls.length > 0 && (
                          <div className="mt-2 grid grid-cols-4 gap-2">
                            {color.image_urls.map((imageUrl, imageIndex) => (
                              <div key={imageUrl} className="relative h-20">
                                <Image src={imageUrl} alt={`Foto ${color.name} ${imageIndex + 1}`} fill unoptimized sizes="80px" className="object-cover" />
                                <button
                                  type="button"
                                  onClick={() => removeVariantImage(colorIndex, imageUrl)}
                                  aria-label={`Hapus foto ${color.name || 'warna'}`}
                                  className="absolute right-1 top-1 bg-noir/80 p-1 text-creme hover:text-red-400"
                                >
                                  <X size={11} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] text-gris-clair">Setiap warna dapat memiliki foto sendiri. Pelanggan akan menekan warna untuk mengganti foto produk.</p>
                </div>
              )}

              <div>
                <label className="text-[10px] tracking-widest uppercase text-gris-clair block mb-1.5">Deskripsi</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark resize-none" />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="w-4 h-4 accent-[#C9A84C]" />
                <span className="text-xs text-gris-clair tracking-widest uppercase">Prioritaskan di katalog</span>
              </label>
            </div>

            <button onClick={save} disabled={loading || uploading} className="btn-gold w-full justify-center flex mt-6 disabled:opacity-50">
              {uploading ? 'Mengunggah...' : loading ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
