import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Diagnóstico de Automatización con IA',
  description: 'Identifica oportunidades de automatización en tu trabajo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div id="app-root">{children}</div>
      </body>
    </html>
  )
}
