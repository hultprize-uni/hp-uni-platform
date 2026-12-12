import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { VisitTracker } from '@/components/analytics/visit-tracker'

const spaceGrotesk = localFont({
  src: './fonts/space-grotesk-latin.woff2',
  weight: '300 700',
  variable: '--font-space-grotesk',
  display: 'swap',
})

// URL pública del sitio. Next.js la usa para formar las URL absolutas de las imágenes de vista previa
// (Open Graph y Twitter); sin ella tomaría el dominio de Vercel del despliegue.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.hultprizeuni.org'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Hult Prize at UNI 2027 — Emprendimiento de impacto',
  description:
    'Transforma tus ideas en startups de impacto global desde la Universidad Nacional de Ingeniería. Participa en Hult Prize at UNI 2027.',
  keywords: [
    'Hult Prize',
    'UNI',
    'Universidad Nacional de Ingeniería',
    'emprendimiento social',
    '2027',
  ],
  openGraph: {
    title: 'Hult Prize at UNI 2027',
    description: 'Transforma tus ideas en startups de impacto global desde la UNI.',
    type: 'website',
    url: '/',
    siteName: 'Hult Prize at UNI',
    locale: 'es_PE',
  },
  // Los íconos se definen con los archivos app/icon.png, app/favicon.ico y app/apple-icon.png.
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#191919',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // data-scroll-behavior: Next.js desactiva el desplazamiento suave solo durante el cambio de página. Sin él, al
    // navegar desde una página desplazada la nueva se abre en esa misma posición y no al inicio.
    <html lang="es" data-scroll-behavior="smooth" className={`dark ${spaceGrotesk.variable} scroll-smooth scroll-pt-20`}>
      <body className="antialiased">
        <VisitTracker />
        {children}
      </body>
    </html>
  )
}
