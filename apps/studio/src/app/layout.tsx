import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Creative OS Studio',
  description: 'Il software di grafica di Creative OS: strumenti, filtri, effetti, generatori procedurali, pattern e modelli.',
}
export const viewport: Viewport = { themeColor: '#0d0d0d' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className="bg-[#0d0d0d] text-white antialiased">{children}</body>
    </html>
  )
}
