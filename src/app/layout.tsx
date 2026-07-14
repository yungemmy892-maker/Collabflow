import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CollabFlow',
  description: 'A drafting table for teams — sketch, sticky-note, and think out loud together in real time.',
}

export const viewport: Viewport = {
  // Prevent iOS auto-zoom on input focus
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  // Respect notch / home bar
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased bg-paper">{children}</body>
    </html>
  )
}