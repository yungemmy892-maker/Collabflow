import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { OfflineMutation, BoardElement } from '@/types/board'

interface CollabFlowDB extends DBSchema {
  // Cached board state
  elements: {
    key: string // elementId
    value: BoardElement & { boardId: string }
    indexes: { by_board: string }
  }
  // Pending mutations to sync
  mutations: {
    key: string // mutation id
    value: OfflineMutation
    indexes: { by_board: string; by_synced: number }
  }
}

let db: IDBPDatabase<CollabFlowDB> | null = null

async function getDB() {
  if (db) return db
  db = await openDB<CollabFlowDB>('collabflow', 1, {
    upgrade(database) {
      const elements = database.createObjectStore('elements', { keyPath: 'id' })
      elements.createIndex('by_board', 'boardId')

      const mutations = database.createObjectStore('mutations', { keyPath: 'id' })
      mutations.createIndex('by_board', 'boardId')
      mutations.createIndex('by_synced', 'synced')
    },
  })
  return db
}

// ─── Element Cache ─────────────────────────────────────────────────────────────

export async function cacheElements(boardId: string, elements: BoardElement[]) {
  const database = await getDB()
  const tx = database.transaction('elements', 'readwrite')
  // Clear old board cache
  const existing = await tx.store.index('by_board').getAllKeys(boardId)
  for (const key of existing) await tx.store.delete(key)
  // Write new
  for (const el of elements) await tx.store.put({ ...el, boardId })
  await tx.done
}

export async function getCachedElements(boardId: string): Promise<BoardElement[]> {
  const database = await getDB()
  const results = await database.getAllFromIndex('elements', 'by_board', boardId)
  return results.map(({ boardId: _b, ...el }) => el as BoardElement)
}

export async function cacheElement(element: BoardElement) {
  const database = await getDB()
  await database.put('elements', { ...element, boardId: element.boardId })
}

export async function removeCachedElement(elementId: string) {
  const database = await getDB()
  await database.delete('elements', elementId)
}

// ─── Offline Mutation Queue ────────────────────────────────────────────────────

export async function enqueueMutation(mutation: OfflineMutation) {
  const database = await getDB()
  await database.put('mutations', mutation)
}

export async function getPendingMutations(boardId: string): Promise<OfflineMutation[]> {
  const database = await getDB()
  const all = await database.getAllFromIndex('mutations', 'by_board', boardId)
  return all.filter((m) => !m.synced).sort((a, b) => a.timestamp - b.timestamp)
}

export async function markMutationSynced(mutationId: string) {
  const database = await getDB()
  const mutation = await database.get('mutations', mutationId)
  if (mutation) {
    await database.put('mutations', { ...mutation, synced: true })
  }
}

export async function clearSyncedMutations(boardId: string) {
  const database = await getDB()
  const tx = database.transaction('mutations', 'readwrite')
  const all = await tx.store.index('by_board').getAll(boardId)
  for (const m of all) {
    if (m.synced) await tx.store.delete(m.id)
  }
  await tx.done
}
