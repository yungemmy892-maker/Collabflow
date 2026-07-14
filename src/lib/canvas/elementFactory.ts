import type {
  BoardElement,
  ElementType,
  StickyNote,
  RectElement,
  CircleElement,
  FreehandElement,
  TextElement,
} from '@/types/board'

export const STICKY_COLORS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fecaca', '#e9d5ff', '#fed7aa']

interface CreateOptions {
  x: number
  y: number
  boardId: string
  userId: string
  zIndex?: number
}

export function createElement(type: ElementType, opts: CreateOptions): BoardElement {
  const base = {
    id: crypto.randomUUID(),              // ✅ fixed: UUID instead of nanoid
    boardId: opts.boardId,
    x: opts.x,
    y: opts.y,
    rotation: 0,
    zIndex: opts.zIndex ?? 0,
    createdBy: opts.userId,
    updatedBy: opts.userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    version: 1,
  }

  switch (type) {
    case 'sticky':
      return {
        ...base,
        type: 'sticky',
        width: 200,
        height: 200,
        content: {
          text: '',
          color: STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)],
          fontSize: 14,
        },
      } satisfies StickyNote

    case 'rect':
      return {
        ...base,
        type: 'rect',
        width: 160,
        height: 100,
        content: {
          fill: '#ffffff',
          stroke: '#1e293b',
          strokeWidth: 2,
          cornerRadius: 4,
        },
      } satisfies RectElement

    case 'circle':
      return {
        ...base,
        type: 'circle',
        width: 100,
        height: 100,
        content: {
          fill: '#ffffff',
          stroke: '#1e293b',
          strokeWidth: 2,
        },
      } satisfies CircleElement

    case 'freehand':
      return {
        ...base,
        type: 'freehand',
        content: {
          points: [],
          stroke: '#1e293b',
          strokeWidth: 3,
          tension: 0.5,
        },
      } satisfies FreehandElement

    case 'text':
      return {
        ...base,
        type: 'text',
        width: 200,
        height: 40,
        content: {
          text: 'Text',
          fontSize: 16,
          fontFamily: 'sans-serif',
          fill: '#1e293b',
          bold: false,
          italic: false,
        },
      } satisfies TextElement

    default:
      throw new Error(`Unknown element type: ${type}`)
  }
}