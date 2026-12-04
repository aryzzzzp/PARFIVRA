import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import ScrollReveal from '@/components/ui/ScrollReveal'
import { getSiteContent, defaultHomeContent } from '@/lib/site-content'

export const dynamic = 'force-dynamic'

const topTickerLabels = ['Parfivra × Clotch', 'Wear the Essence', 'Fragrance & Fashion', 'Quiet Luxury', 'Timeless Essentials']
const bottomTickerLabels = ['Discover Your Signature', 'Clotch Essentials', 'Parfum Parfivra', 'Timeless by Design', 'Wear the Essence']

function MarqueeDivider({ labels }: { labels: string[] }) {
  return (
    <section className="atelier-marquee overflow-hidden py-4">
      <div className="flex w-max whitespace-nowrap text-[10px] uppercase tracking-[0.28em] will-change-transform" style={{ animation: 'marquee 24s linear infinite' }}>
        {Array.from({ length: 4 }).map((_, group) => (
          <div key={group} className="flex shrink-0 items-center gap-6 pr-6">
            {labels.map((text) => <span key={`${group}-${text}`}>{text}<span className="ml-6 opacity-50">✳</span></span>)}
          </div>
        ))}
      </div>
    </section>
  )
}

export default async function HomePage() {
  const content = await getSiteContent('home', defaultHomeContent)

  return (
    <div className="atelier-home">
      <Navbar />
      <main>
        <section className="atelier-hero">
          <div className="atelier-hero-visual" role="img" aria-label="Kampanye editorial Parfivra dan Clotch">
            <div className="atelier-slide-index" aria-label="Slide 1 dari 3"><span>01</span><i /><span>02</span><span>03</span></div>
            <div className="atelier-image-caption">THE ART OF PRESENCE · NO. 01</div>
          </div>
          <div className="atelier-hero-copy">
            <div className="atelier-emblem" aria-hidden="true"><span>P</span><i>F</i></div>
            <p className="atelier-hero-wordmark">PARFIVRA <span>×</span> CLOTCH</p>
            <p className="atelier-hero-tagline">{content.title}<br /><em>{content.accent}</em></p>
            <span className="atelier-hero-rule" />
            <p className="atelier-hero-description">{content.description}</p>
            <Link href="/shop/catalog" className="atelier-text-link">Discover collection <span>⟶</span></Link>
            <p className="atelier-hero-edition">FRAGRANCE · FASHION · A LASTING IMPRESSION</p>
          </div>
        </section>

        <ScrollReveal>
          <section className="atelier-world" id="philosophy">
            <div className="atelier-philosophy-image atelier-philosophy-detail" role="img" aria-label="Detail material busana Clotch" />
            <div className="atelier-philosophy-copy">
              <p className="atelier-eyebrow"><span /> OUR PHILOSOPHY</p>
              <h2>Minimal in design.<br /><em>Maximal in impact.</em></h2>
              <p>Parfivra × Clotch is more than fragrance and fashion — it is a statement of identity, crafted for those who lead with quiet confidence.</p>
              <Link href="/about" className="atelier-text-link">Discover our story <span>⟶</span></Link>
            </div>
            <div className="atelier-philosophy-image atelier-philosophy-portrait" role="img" aria-label="Siluet editorial koleksi Clotch" />
          </section>
        </ScrollReveal>

        <MarqueeDivider labels={topTickerLabels} />

        <ScrollReveal>
          <section className="atelier-manifesto">
            <div className="atelier-manifesto-image" role="img" aria-label="A quiet luxury wardrobe in warm natural light" />
            <div className="atelier-manifesto-copy">
              <p className="atelier-eyebrow"><span /> CLOTCH × PARFIVRA</p>
              <h2>Not just what<br />you wear.<br /><em>How you stay.</em></h2>
              <p>Mulai dari potongan esensial Clotch hingga aroma Parfivra, setiap detail dirancang untuk menemani harimu—dan tinggal dalam ingatan.</p>
              <Link href="/about" className="atelier-text-link">Temukan cerita kami <span>⟶</span></Link>
            </div>
          </section>
        </ScrollReveal>
      </main>
      <MarqueeDivider labels={bottomTickerLabels} />
      <Footer />
    </div>
  )
}
