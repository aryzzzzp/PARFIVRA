export type HomeContent = {
  eyebrow: string
  title: string
  accent: string
  description: string
}

export type AboutContent = {
  eyebrow: string
  title: string
  paragraphs: string
  imageUrl: string
}

export const defaultHomeContent: HomeContent = {
  eyebrow: 'Parfivra × Clotch · Est. 2026',
  title: 'Timeless style.',
  accent: 'Eternal presence.',
  description: 'Wewangian yang meninggalkan kesan. Pakaian yang terasa seperti dirimu sendiri. Temukan identitas Parfivra × Clotch.',
}

export const defaultAboutContent: AboutContent = {
  eyebrow: 'Cerita Parfivra × Clotch',
  title: 'Satu identitas. Dua ekspresi.',
  paragraphs: 'Parfivra × Clotch memadukan seni wewangian dengan gaya berpakaian yang timeless. Satu aroma khas, satu lemari esensial—keduanya menjadi cara personal untuk meninggalkan kesan.\n\nClotch menghadirkan fashion unisex yang terinspirasi quiet luxury, old money, dan modern classic. Parfivra melengkapinya dengan pilihan aroma untuk setiap momen.\n\nKami percaya gaya terbaik tidak perlu berteriak. Cukup hadir dengan tenang, terasa personal, dan tetap diingat.',
  imageUrl: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90',
}
