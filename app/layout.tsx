import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'

const siteUrl = 'https://tozato-ai-core.vercel.app'
const previewImage = '/tozato-ai-core-banner.gif'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Tozato AI Core',
  description:
    'Tozato AI Core — Engenharia 4.0 e Inteligência Artificial. Assistente inteligente para produtividade, desenvolvimento e automação.',
  applicationName: 'Tozato AI Core',
  openGraph: {
    title: 'Tozato AI Core | Engenharia 4.0 e Inteligência Artificial',
    siteName: 'Tozato AI Core',
    description:
      'Engenharia 4.0 e Inteligência Artificial. Conheça o Tozato AI Core.',
    url: siteUrl,
    images: [
      {
        url: previewImage,
        width: 640,
        height: 336,
        type: 'image/gif',
        alt: 'Tozato AI Core — Engenharia 4.0 e Inteligência Artificial',
      },
    ],
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tozato AI Core | Engenharia 4.0 e Inteligência Artificial',
    description:
      'Engenharia 4.0 e Inteligência Artificial. Conheça o Tozato AI Core.',
    images: [previewImage],
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}<Analytics /></body>
    </html>
  )
}
