'use client'

import { useCallback, useRef } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { useBoardStore } from '@/store/boardStore'
import { useHistoryStore } from '@/store/historyStore'
import { useOfflineSync } from '@/hooks/useOfflineSync'
import type { ImageElement } from '@/types/board'

interface UseImageUploadOptions {
  boardId: string
  userId: string
}

export function useImageUpload({ boardId, userId }: UseImageUploadOptions) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { upsertElement, elements, view, setActiveTool } = useBoardStore()
  const { push } = useHistoryStore()
  const { mutate } = useOfflineSync(boardId)

  const openFilePicker = useCallback(() => {
    if (!fileInputRef.current) {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml'
      input.style.display = 'none'
      document.body.appendChild(input)
      fileInputRef.current = input
    }
    fileInputRef.current.onchange = handleFileChange
    // Some browsers fire 'cancel' when the picker is dismissed without a
    // file — without this the toolbar stays stuck on the image tool.
    fileInputRef.current.oncancel = () => setActiveTool('select')
    fileInputRef.current.click()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleFileChange = useCallback(
    async (e: Event) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      // Validate size (max 5 MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image must be under 5 MB')
        setActiveTool('select')
        return
      }

      const supabase = getSupabaseClient()
      const ext = file.name.split('.').pop()
      // ✅ Use UUID for filename to avoid collisions and maintain consistency
      const path = `boards/${boardId}/${crypto.randomUUID()}.${ext}`

      // Upload to Supabase Storage bucket "board-images"
      const { error: uploadError } = await supabase.storage
        .from('board-images')
        .upload(path, file, { contentType: file.type, upsert: false })

      if (uploadError) {
        console.error('[ImageUpload] Upload failed', uploadError)
        alert('Image upload failed: ' + uploadError.message)
        setActiveTool('select')
        return
      }

      const { data: urlData } = supabase.storage.from('board-images').getPublicUrl(path)
      const publicUrl = urlData.publicUrl

      // Get natural image dimensions
      const img = new window.Image()
      img.src = publicUrl
      await new Promise<void>((res) => { img.onload = () => res() })

      const maxW = 400
      const ratio = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1
      const width = img.naturalWidth * ratio
      const height = img.naturalHeight * ratio

      // Place at center of current viewport
      const centerX = (-view.x + window.innerWidth / 2) / view.scale - width / 2
      const centerY = (-view.y + window.innerHeight / 2) / view.scale - height / 2

      // ✅ Use UUID for element id
      const el: ImageElement = {
        id: crypto.randomUUID(),
        boardId,
        type: 'image',
        x: centerX,
        y: centerY,
        width,
        height,
        rotation: 0,
        zIndex: elements.size,
        content: { url: publicUrl, opacity: 1 },
        createdBy: userId,
        updatedBy: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
      }

      upsertElement(el)
      await mutate('INSERT', el.id, el)
      push({ type: 'CREATE', elementId: el.id, forward: el, inverse: null, timestamp: Date.now() })
      setActiveTool('select')

      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = ''
    },
    [boardId, userId, elements.size, view, upsertElement, mutate, push, setActiveTool]
  )

  return { openFilePicker }
}