import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'CollabFlow',
  description: 'Real-time collaborative whiteboard',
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
      <body className="antialiased bg-slate-50">{children}</body>
    </html>
  )
}