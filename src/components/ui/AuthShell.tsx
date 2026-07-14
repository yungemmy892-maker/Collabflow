import React from 'react'

/**
 * Wordmark used on the dashboard header and the auth hero panel.
 * A pen-nib mark rather than a generic four-square grid — ties the
 * icon to "drafting" rather than "generic app tiles".
 */
export function Mark({ className = 'w-8 h-8', light = false }: { className?: string; light?: boolean }) {
  return (
    <div className={`${className} rounded-xl bg-indigo-500 flex items-center justify-center shadow-sm flex-shrink-0`}>
      <svg viewBox="0 0 20 20" fill="none" className="w-[58%] h-[58%]">
        <path
          d="M4 16 L13 3.5 C13.8 2.4 15.4 2.6 16 3.8 C16.5 4.9 16 6.2 15 6.9 L6 16 L3.2 16.8 Z"
          fill={light ? '#0d151c' : 'white'}
        />
        <path d="M11 5.5 L14.5 8" stroke={light ? '#f4f5f0' : '#0d151c'} strokeWidth="1.1" strokeLinecap="round" opacity="0.55" />
      </svg>
    </div>
  )
}

export function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <Mark />
      <span className={`font-display font-semibold text-xl tracking-tight ${light ? 'text-paper' : 'text-ink-900'}`}>
        CollabFlow
      </span>
    </div>
  )
}

/**
 * Split-screen auth shell: an ink-dark hero panel with the brand
 * story on desktop, a plain paper surface with the form on top.
 * Collapses to a single paper column on small screens.
 */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string
  title: string
  subtitle: string
  children: React.ReactNode
  footer: React.ReactNode
}) {
  return (
    <div className="min-h-screen min-h-dvh w-full flex bg-paper">
      {/* ── Hero panel — desktop only ─────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[46%] bg-ink-900 relative overflow-hidden flex-col justify-between p-12 xl:p-16">
        {/* Blueprint dot grid */}
        <div
          className="absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage: 'radial-gradient(#3a4d5c 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        {/* Soft radial glow */}
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-cobalt-500/20 blur-3xl" />

        <div className="relative">
          <Wordmark light />
        </div>

        <div className="relative">
          <p className="font-display text-3xl xl:text-4xl font-semibold text-paper leading-[1.15] max-w-md">
            The whiteboard where a team&apos;s thinking happens out loud.
          </p>
          <p className="text-ink-100/70 text-sm mt-4 max-w-sm leading-relaxed">
            Sticky notes, shapes, and freehand sketches — synced live, with
            every cursor and change showing up the instant it happens.
          </p>
        </div>

        <div className="relative flex items-center gap-6 text-xs text-ink-100/50">
          <span>Real-time sync</span>
          <span className="w-1 h-1 rounded-full bg-ink-100/30" />
          <span>Offline-first</span>
          <span className="w-1 h-1 rounded-full bg-ink-100/30" />
          <span>Free to start</span>
        </div>
      </div>

      {/* ── Form panel ─────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8">
            <Wordmark />
          </div>

          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-indigo-600 mb-2">
            {eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-ink-900 mb-1.5">
            {title}
          </h1>
          <p className="text-ink-400 text-sm mb-7">{subtitle}</p>

          {children}

          <div className="text-center text-sm text-ink-400 mt-6">{footer}</div>
        </div>
      </div>
    </div>
  )
}
