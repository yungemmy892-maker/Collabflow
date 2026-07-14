import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // CollabFlow brand — "drafting table" identity: graphite ink,
        // cool paper, marker-amber for action, blueprint-cobalt for
        // selection/presence. `indigo` is remapped so every existing
        // bg-indigo-*/text-indigo-*/ring-indigo-* usage across the app
        // repaints to the new accent without touching every call site.
        indigo: {
          50: '#fff8ea',
          100: '#ffedc4',
          200: '#ffdb8f',
          300: '#ffc257',
          400: '#faa62f',
          500: '#f2921a',
          600: '#dd7a0f',
          700: '#b7600d',
          800: '#8f4a10',
          900: '#733d10',
        },
        cobalt: {
          50: '#eef4ff',
          100: '#dce8ff',
          400: '#5b8bff',
          500: '#3468f0',
          600: '#2551d1',
          700: '#1e3fa8',
        },
        ink: {
          50: '#eef1f3',
          100: '#dbe1e5',
          400: '#5c7182',
          600: '#37495a',
          700: '#283a49',
          800: '#1c2a36',
          900: '#141e27',
          950: '#0d151c',
        },
        paper: {
          DEFAULT: '#f4f5f0',
          dim: '#eceee6',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'ui-sans-serif', 'sans-serif'],
        sans: ['var(--font-body)', 'ui-sans-serif', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'toolbar': '0 2px 12px rgba(13,21,28,0.10), 0 1px 3px rgba(13,21,28,0.08)',
        'element': '0 2px 8px rgba(13,21,28,0.12), 0 1px 2px rgba(13,21,28,0.08)',
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'scale-in': 'scaleIn 0.1s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}

export default config
