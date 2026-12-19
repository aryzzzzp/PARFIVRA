import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const inter = localFont({
  src: '../public/fonts/inter-latin-variable.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
})

const cormorant = localFont({
  src: [
    {
      path: '../public/fonts/cormorant-garamond-latin-variable.woff2',
      weight: '300 600',
      style: 'normal',
    },
    {
      path: '../public/fonts/cormorant-garamond-italic-latin-variable.woff2',
      weight: '300 600',
      style: 'italic',
    },
  ],
  variable: '--font-cormorant',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Parfivra × Clotch — Wear the Essence',
  description: 'Parfum khas dan fashion timeless. Temukan identitas Parfivra × Clotch.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="bg-noir text-creme font-sans antialiased selection:bg-or selection:text-noir">
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#2A2A35',
              color: '#F5EDD8',
              border: '1px solid rgba(201,168,76,0.3)',
            },
          }}
        />
        {children}
      </body>
    </html>
  )
}
