// ─── Element Types ────────────────────────────────────────────────────────────

export type ElementType = 'sticky' | 'rect' | 'circle' | 'freehand' | 'text' | 'image'

export type ToolType = ElementType | 'select' | 'pan' | 'eraser'

export interface BaseElement {
  id: string
  boardId: string
  type: ElementType
  x: number
  y: number
  width?: number
  height?: number
  rotation: number
  zIndex: number
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
  version: number
}

export interface StickyNote extends BaseElement {
  type: 'sticky'
  content: {
    text: string
    color: string // background color
    fontSize: number
  }
}

export interface RectElement extends BaseElement {
  type: 'rect'
  content: {
    fill: string
    stroke: string
    strokeWidth: number
    cornerRadius: number
  }
}

export interface CircleElement extends BaseElement {
  type: 'circle'
  content: {
    fill: string
    stroke: string
    strokeWidth: number
  }
}

export interface FreehandElement extends BaseElement {
  type: 'freehand'
  content: {
    points: number[] // flat array [x1,y1,x2,y2,...]
    stroke: string
    strokeWidth: number
    tension: number
  }
}

export interface TextElement extends BaseElement {
  type: 'text'
  content: {
    text: string
    fontSize: number
    fontFamily: string
    fill: string
    bold: boolean
    italic: boolean
  }
}

export interface ImageElement extends BaseElement {
  type: 'image'
  content: {
    url: string
    opacity: number
  }
}

export type BoardElement =
  | StickyNote
  | RectElement
  | CircleElement
  | FreehandElement
  | TextElement
  | ImageElement

// ─── Board / Workspace ────────────────────────────────────────────────────────

export interface Board {
  id: string
  name: string
  ownerId: string
  inviteCode: string
  createdAt: string
  updatedAt: string
}

export interface BoardMember {
  boardId: string
  userId: string
  role: 'owner' | 'editor'
  joinedAt: string
  profile: UserProfile
}

export interface UserProfile {
  id: string
  displayName: string
  color: string
  avatarUrl?: string
}

// ─── Presence ─────────────────────────────────────────────────────────────────

export interface CursorState {
  userId: string
  displayName: string
  color: string
  x: number
  y: number
  tool: ToolType
  selectedElementId?: string
}

// ─── History (Undo/Redo) ──────────────────────────────────────────────────────

export type HistoryActionType = 'CREATE' | 'UPDATE' | 'DELETE' | 'BATCH'

export interface HistoryAction {
  type: HistoryActionType
  // For CREATE: forward = element, inverse = null
  // For DELETE: forward = null, inverse = element
  // For UPDATE: forward = partial new state, inverse = partial old state
  elementId: string
  forward: Partial<BoardElement> | null
  inverse: Partial<BoardElement> | null
  timestamp: number
}

export interface BatchHistoryAction {
  type: 'BATCH'
  actions: Omit<HistoryAction, 'type'>[]
  timestamp: number
}

// ─── Offline Queue ────────────────────────────────────────────────────────────

export type MutationType = 'INSERT' | 'UPDATE' | 'DELETE'

export interface OfflineMutation {
  id: string
  boardId: string
  mutationType: MutationType
  elementId: string
  payload: Partial<BoardElement>
  timestamp: number
  synced: boolean
}

// ─── Canvas View ──────────────────────────────────────────────────────────────

export interface ViewState {
  x: number       // pan offset x
  y: number       // pan offset y
  scale: number   // zoom level
}
