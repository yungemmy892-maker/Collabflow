# CollabFlow — Real-Time Collaborative Whiteboard

A production-grade multiplayer whiteboard built with Next.js, Supabase, Konva.js, and Zustand.

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Auth + Realtime + DB | Supabase |
| Canvas Rendering | Konva.js + react-konva |
| State Management | Zustand |
| Styling | Tailwind CSS |
| Offline Persistence | IndexedDB (idb) |
| Deployment | Vercel |

## Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── signup/page.tsx
│   ├── dashboard/page.tsx          # Workspace list
│   ├── board/[boardId]/page.tsx    # Main whiteboard
│   └── layout.tsx
├── components/
│   ├── board/
│   │   ├── Canvas.tsx              # Konva stage + layers
│   │   ├── Toolbar.tsx             # Tool selector
│   │   ├── ElementRenderer.tsx     # Shapes, notes, drawings
│   │   ├── CursorOverlay.tsx       # Remote cursors
│   │   └── Minimap.tsx             # Overview minimap
│   ├── presence/
│   │   └── ActiveUsers.tsx         # Online user list
│   └── ui/                         # Buttons, modals, etc.
├── store/
│   ├── boardStore.ts               # Canvas elements, selection
│   ├── presenceStore.ts            # Cursor positions, active users
│   └── historyStore.ts             # Undo/redo stack
├── hooks/
│   ├── useRealtimeBoard.ts         # Supabase realtime subscription
│   ├── usePresence.ts              # Cursor broadcast
│   ├── useUndoRedo.ts              # History management
│   └── useOfflineSync.ts           # IndexedDB + sync on reconnect
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser client
│   │   ├── server.ts               # Server client
│   │   └── types.ts                # DB type definitions
│   ├── canvas/
│   │   ├── elementFactory.ts       # Create elements with defaults
│   │   ├── hitTest.ts              # Click/selection detection
│   │   └── transform.ts            # Resize/move helpers
│   └── offline/
│       └── indexeddb.ts            # IDB wrapper
└── types/
    └── board.ts                    # Shared types
```

## Setup

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/collabflow
cd collabflow
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Fill in your Supabase credentials (see `.env.example`).

### 3. Set up Supabase

Run the SQL in `supabase/schema.sql` in your Supabase SQL editor.

Enable Realtime for the `elements` and `boards` tables in the Supabase dashboard.

### 4. Run locally

```bash
npm run dev
```

## Supabase Schema

See `supabase/schema.sql` for the full schema.

Key tables:
- `profiles` — user display name, color
- `boards` — workspace metadata + invite codes
- `board_members` — who has access to which board
- `elements` — all whiteboard elements (sticky notes, shapes, drawings)

## Architecture Notes

### Realtime Sync

Elements are synced via Supabase Realtime (Postgres changes). Each mutation (create/update/delete) writes to Supabase, which broadcasts to all subscribers. The local store is updated optimistically first for zero-latency feel.

### Presence

Cursor positions use Supabase Realtime **Presence** channels — lightweight ephemeral state that doesn't hit the database.

### Undo/Redo

History is maintained locally per-user using an action stack in Zustand. Actions are typed operations (`MOVE`, `CREATE`, `DELETE`, `RESIZE`, `EDIT`). Undoing replays the inverse operation and also syncs to Supabase.

### Offline

On disconnect, mutations queue in IndexedDB. On reconnect, the queue flushes in order. Timestamps + element version fields prevent stale overwrites.

## Deployment

```bash
vercel deploy
```

Set env vars in Vercel dashboard matching `.env.example`.
