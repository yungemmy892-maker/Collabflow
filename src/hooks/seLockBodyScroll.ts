'use client'

import { useEffect } from 'react'

/**
 * Adds `board-page` to <body> while the canvas page is mounted,
 * which triggers overflow:hidden via globals.css.
 * Cleans up automatically on unmount (back to dashboard).
 */
export function useLockBodyScroll() {
  useEffect(() => {
    document.body.classList.add('board-page')
    return () => {
      document.body.classList.remove('board-page')
    }
  }, [])
}