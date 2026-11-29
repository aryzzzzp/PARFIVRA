import Link from 'next/link'
import { MessageCircle } from 'lucide-react'

export default function Footer() {
  const waNumber = process.env.NEXT_PUBLIC_WA_NUMBER || '6282247484376'
  const waLink = `https://wa.me/${waNumber}?text=Halo%20Parfivra%20%C3%97%20Clotch,%20saya%20ingin%20bertanya%20tentang%20produk`

  return (
    <footer id="contact" className="border-t border-or/30 bg-noir">
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-12">
        <div className="md:col-span-2">
          <p className="font-display text-2xl tracking-[0.2em] text-or uppercase mb-1">ParFivra × Clotch</p>
          <p className="mb-4 text-[10px] uppercase tracking-[0.25em] text-gris-clair">Wear the Essence</p>
          <p className="text-sm text-gris-clair leading-relaxed max-w-xs">
            Dua ekspresi, satu identitas. Parfum khas dan fashion timeless untuk setiap harimu.
          </p>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 bg-[#25D366] text-white px-5 py-2.5 text-xs tracking-widest uppercase font-medium hover:bg-[#20bc5a] transition-colors"
          >
            <MessageCircle size={16} />
            Chat Admin WhatsApp
          </a>
        </div>

        <div>
          <h4 className="text-[10px] tracking-[0.3em] uppercase text-or mb-5">Koleksi</h4>
          <ul className="space-y-3 list-none">
            {[
              { label: 'Parfum Parfivra', href: '/shop/catalog?type=perfume' },
              { label: 'Koleksi Clotch', href: '/shop/catalog?type=clothing' },
              { label: 'Semua Koleksi', href: '/shop/catalog' },
            ].map((item) => (
              <li key={item.label}>
                <Link href={item.href} className="text-sm text-gris-clair hover:text-creme transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-[10px] tracking-[0.3em] uppercase text-or mb-5">Info</h4>
          <ul className="space-y-3 list-none">
            {['Tentang Kami', 'Cara Pemesanan', 'Pengiriman', 'Kebijakan Retur'].map((label) => (
              <li key={label}>
                <Link href="/" className="text-sm text-gris-clair hover:text-creme transition-colors">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/5 px-6 py-5 flex flex-col md:flex-row justify-between items-center gap-3">
        <p className="text-xs text-gris-clair">© 2026 ParFivra × Clotch. Seluruh hak cipta dilindungi.</p>
        <p className="text-xs text-gris-clair">Dibuat dengan cinta di Indonesia</p>
      </div>
    </footer>
  )
}
