'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase'
import { AboutContent, defaultAboutContent, defaultHomeContent, HomeContent } from '@/lib/site-content-defaults'
import { FileText, Globe2, ImagePlus, Save, Wrench } from 'lucide-react'

type PageKey = 'home' | 'about'
type MaintenanceSettings = { enabled: boolean; message: string }

const defaultMaintenanceMessage = 'Kami sedang melakukan perawatan agar pengalaman berbelanja Anda semakin baik. Silakan kembali beberapa saat lagi.'

function Field({ label, value, onChange, multiline = false, hint }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; hint?: string }) {
  return <div><label className="mb-2 block text-xs font-medium text-[#555f70]">{label}</label>{multiline ? <textarea rows={5} value={value} onChange={(e) => onChange(e.target.value)} className="input-dark resize-y rounded-lg" /> : <input value={value} onChange={(e) => onChange(e.target.value)} className="input-dark rounded-lg" />}{hint && <p className="mt-2 text-xs text-[#8a92a0]">{hint}</p>}</div>
}

export default function AdminContentPage() {
  const supabase = useMemo(() => createClient(), [])
  const [home, setHome] = useState<HomeContent>(defaultHomeContent)
  const [about, setAbout] = useState<AboutContent>(defaultAboutContent)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<PageKey | null>(null)
  const [uploading, setUploading] = useState(false)
  const [maintenance, setMaintenance] = useState<MaintenanceSettings>({ enabled: false, message: defaultMaintenanceMessage })
  const [maintenanceSaving, setMaintenanceSaving] = useState(false)
  const [maintenanceLoadError, setMaintenanceLoadError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('site_pages').select('slug, content').in('slug', ['home', 'about'])
    if (error && error.code !== '42P01') toast.error(`Konten tidak dapat dimuat: ${error.message}`)
    for (const page of data || []) {
      if (page.slug === 'home') setHome({ ...defaultHomeContent, ...(page.content as Partial<HomeContent>) })
      if (page.slug === 'about') setAbout({ ...defaultAboutContent, ...(page.content as Partial<AboutContent>) })
    }
    const { data: settings, error: settingsError } = await supabase
      .from('site_settings')
      .select('maintenance_enabled, maintenance_message')
      .eq('id', 'site')
      .maybeSingle()
    if (settingsError) {
      const migration = 'Jalankan supabase/add_site_maintenance.sql di Supabase SQL Editor.'
      setMaintenanceLoadError(settingsError.code === '42P01' ? migration : settingsError.message)
      if (settingsError.code !== '42P01') toast.error(`Pengaturan maintenance tidak dapat dimuat: ${settingsError.message}`)
    } else if (settings) {
      setMaintenance({ enabled: settings.maintenance_enabled, message: settings.maintenance_message })
    }
    setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const save = async (slug: PageKey, content: HomeContent | AboutContent) => {
    setSaving(slug)
    const { error } = await supabase.from('site_pages').upsert({ slug, content, updated_at: new Date().toISOString() })
    setSaving(null)
    if (error) return toast.error(error.code === '42P01' ? 'Tabel konten belum tersedia. Jalankan pembaruan schema.sql di Supabase.' : `Gagal menyimpan: ${error.message}`)
    toast.success(`Konten ${slug === 'home' ? 'Beranda' : 'Tentang Kami'} diperbarui.`)
  }
  const persistMaintenance = async (settings: MaintenanceSettings) => {
    setMaintenanceSaving(true)
    const { error } = await supabase.from('site_settings').upsert({
      id: 'site',
      maintenance_enabled: settings.enabled,
      maintenance_message: settings.message.trim() || defaultMaintenanceMessage,
      updated_at: new Date().toISOString(),
    })
    setMaintenanceSaving(false)
    if (error) {
      toast.error(error.code === '42P01'
        ? 'Fitur maintenance belum tersedia. Jalankan supabase/add_site_maintenance.sql di Supabase SQL Editor.'
        : `Pengaturan maintenance gagal disimpan: ${error.message}`)
      return false
    }
    setMaintenance({ ...settings, message: settings.message.trim() || defaultMaintenanceMessage })
    return true
  }
  const toggleMaintenance = async () => {
    const updated = { ...maintenance, enabled: !maintenance.enabled }
    if (await persistMaintenance(updated)) {
      toast.success(updated.enabled ? 'Mode maintenance diaktifkan.' : 'Mode maintenance dinonaktifkan.')
    }
  }
  const saveMaintenance = async () => {
    if (await persistMaintenance(maintenance)) toast.success('Pengaturan maintenance berhasil disimpan.')
  }
  const setHomeValue = (key: keyof HomeContent, value: string) => setHome((current) => ({ ...current, [key]: value }))
  const setAboutValue = (key: keyof AboutContent, value: string) => setAbout((current) => ({ ...current, [key]: value }))

  const uploadAboutImage = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Pilih file gambar (JPG, PNG, WEBP, atau GIF).')
    if (file.size > 5 * 1024 * 1024) return toast.error('Ukuran gambar maksimal 5 MB.')

    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `about/${crypto.randomUUID()}.${extension}`
    setUploading(true)
    const { error } = await supabase.storage.from('site-assets').upload(path, file, {
      cacheControl: '3600',
      contentType: file.type,
    })
    setUploading(false)
    if (error) return toast.error(`Gagal mengunggah gambar: ${error.message}`)

    const { data } = supabase.storage.from('site-assets').getPublicUrl(path)
    setAboutValue('imageUrl', data.publicUrl)
    toast.success('Gambar berhasil diunggah. Klik Simpan Tentang Kami untuk menerapkannya.')
  }

  if (loading) return <div className="max-w-6xl animate-pulse space-y-5"><div className="h-8 w-56 rounded bg-[#e6e9ee]" /><div className="h-4 w-80 rounded bg-[#e6e9ee]" /><div className="h-72 rounded-xl bg-white" /></div>

  const sectionClass = 'overflow-hidden rounded-xl border border-[#e7e9ed] bg-white shadow-sm'
  const sectionHeaderClass = 'flex items-center gap-3 border-b border-[#eef0f3] px-5 py-5 md:px-7'

  return <div className="mx-auto max-w-6xl">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a7a36]">Workspace / Pengaturan situs</p>
        <h1 className="text-2xl font-semibold tracking-tight text-[#202534] md:text-3xl">Konten situs</h1>
        <p className="mt-2 text-sm text-[#717b8b]">Kelola materi yang ditampilkan pada halaman publik ParFivra.</p>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-[#e7e9ed] bg-white px-3 py-2 text-xs text-[#687181]">
        <Globe2 size={15} className="text-[#8b6a24]" /> Beranda & Tentang Kami
      </div>
    </div>

    <section className={`${sectionClass} mb-6`}>
      <div className={sectionHeaderClass}>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f7f3e9] text-[#8b6a24]"><Wrench size={18} /></span>
        <div><h2 className="text-base font-semibold text-[#303746]">Mode maintenance</h2><p className="mt-1 text-xs text-[#8a92a0]">Tutup sementara halaman publik saat situs sedang diperbaiki.</p></div>
      </div>
      <div className="grid gap-5 p-5 md:p-7">
        {maintenanceLoadError ? (
          <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{maintenanceLoadError}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#eef0f3] bg-[#fbfbfc] p-4">
              <div>
                <p className="text-sm font-medium text-[#303746]">{maintenance.enabled ? 'Maintenance aktif' : 'Situs online'}</p>
                <p className="mt-1 text-xs text-[#8a92a0]">Sakelar langsung disimpan. Panel admin dan halaman login tetap dapat diakses.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={maintenance.enabled}
                onClick={toggleMaintenance}
                disabled={maintenanceSaving}
                className={`relative h-7 w-12 rounded-full transition-colors ${maintenance.enabled ? 'bg-[#8b6a24]' : 'bg-[#cbd0d8]'}`}
                aria-label={maintenance.enabled ? 'Nonaktifkan mode maintenance' : 'Aktifkan mode maintenance'}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${maintenance.enabled ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
            <div>
              <label htmlFor="maintenance-message" className="mb-2 block text-xs font-medium text-[#555f70]">Pesan untuk pengunjung</label>
              <textarea
                id="maintenance-message"
                rows={3}
                value={maintenance.message}
                disabled={maintenanceSaving}
                onChange={(event) => setMaintenance((current) => ({ ...current, message: event.target.value }))}
                className="input-dark resize-y rounded-lg"
              />
            </div>
          </>
        )}
      </div>
      {!maintenanceLoadError && (
        <div className="flex justify-end border-t border-[#eef0f3] bg-[#fbfbfc] px-5 py-4 md:px-7">
          <button onClick={saveMaintenance} disabled={maintenanceSaving} className="inline-flex items-center gap-2 rounded-lg bg-[#8b6a24] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#74571d] disabled:opacity-50">
            <Save size={14} /> {maintenanceSaving ? 'Menyimpan…' : 'Simpan pesan maintenance'}
          </button>
        </div>
      )}
    </section>

    <section className={`${sectionClass} mb-6`}>
      <div className={sectionHeaderClass}>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f7f3e9] text-[#8b6a24]"><FileText size={18} /></span>
        <div><h2 className="text-base font-semibold text-[#303746]">Beranda</h2><p className="mt-1 text-xs text-[#8a92a0]">Teks pembuka halaman utama.</p></div>
      </div>
      <div className="grid gap-5 p-5 md:grid-cols-2 md:p-7">
        <Field label="Label atas" value={home.eyebrow} onChange={(value) => setHomeValue('eyebrow', value)} />
        <Field label="Kata aksen" value={home.accent} onChange={(value) => setHomeValue('accent', value)} />
        <div className="md:col-span-2"><Field label="Judul utama" value={home.title} onChange={(value) => setHomeValue('title', value)} /></div>
        <div className="md:col-span-2"><Field label="Deskripsi" value={home.description} onChange={(value) => setHomeValue('description', value)} multiline /></div>
      </div>
      <div className="flex justify-end border-t border-[#eef0f3] bg-[#fbfbfc] px-5 py-4 md:px-7">
        <button onClick={() => save('home', home)} disabled={saving !== null} className="inline-flex items-center gap-2 rounded-lg bg-[#8b6a24] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#74571d] disabled:opacity-50">
          <Save size={14} /> {saving === 'home' ? 'Menyimpan…' : 'Simpan perubahan'}
        </button>
      </div>
    </section>

    <section className={sectionClass}>
      <div className={sectionHeaderClass}>
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f7f3e9] text-[#8b6a24]"><ImagePlus size={18} /></span>
        <div><h2 className="text-base font-semibold text-[#303746]">Tentang Kami</h2><p className="mt-1 text-xs text-[#8a92a0]">Cerita brand dan gambar halaman tentang.</p></div>
      </div>
      <div className="grid gap-5 p-5 md:p-7">
        <Field label="Label atas" value={about.eyebrow} onChange={(value) => setAboutValue('eyebrow', value)} />
        <Field label="Judul utama" value={about.title} onChange={(value) => setAboutValue('title', value)} />
        <Field label="Isi cerita" value={about.paragraphs} onChange={(value) => setAboutValue('paragraphs', value)} multiline hint="Pisahkan paragraf dengan satu baris kosong." />
        <div className="rounded-lg border border-dashed border-[#d9dde4] bg-[#fbfbfc] p-4">
          <label className="mb-2 block text-xs font-medium text-[#555f70]">Unggah gambar</label>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => uploadAboutImage(event.target.files?.[0])} disabled={uploading} className="block w-full text-sm text-[#717b8b] file:mr-4 file:rounded-md file:border-0 file:bg-[#f0e9d8] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-[#74571d] hover:file:bg-[#e9dfc9] disabled:opacity-50" />
          <p className="mt-2 text-xs text-[#8a92a0]">JPG, PNG, WEBP, atau GIF hingga 5 MB. Simpan perubahan setelah unggahan selesai.</p>
        </div>
        <Field label="URL gambar" value={about.imageUrl} onChange={(value) => setAboutValue('imageUrl', value)} hint="Terisi otomatis setelah unggah, atau masukkan URL gambar secara manual." />
      </div>
      <div className="flex justify-end border-t border-[#eef0f3] bg-[#fbfbfc] px-5 py-4 md:px-7">
        <button onClick={() => save('about', about)} disabled={saving !== null || uploading} className="inline-flex items-center gap-2 rounded-lg bg-[#8b6a24] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#74571d] disabled:opacity-50">
          <Save size={14} /> {uploading ? 'Mengunggah…' : saving === 'about' ? 'Menyimpan…' : 'Simpan perubahan'}
        </button>
      </div>
    </section>
  </div>
}
