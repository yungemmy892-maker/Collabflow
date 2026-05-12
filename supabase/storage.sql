-- ─── Supabase Storage: board-images bucket ───────────────────────────────────
-- Run this in the Supabase SQL editor AFTER running schema.sql

-- Create the storage bucket (public so images are accessible via public URL)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'board-images',
  'board-images',
  true,
  5242880,  -- 5 MB limit
  array['image/jpeg','image/png','image/gif','image/webp','image/svg+xml']
)
on conflict (id) do nothing;

-- Allow board members to upload images
create policy "board_members_can_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'board-images'
    and auth.uid() is not null
    -- Path must be: boards/{boardId}/{filename}
    and (storage.foldername(name))[1] = 'boards'
  );

-- Allow anyone to read images (bucket is public)
create policy "public_read_board_images"
  on storage.objects for select
  using (bucket_id = 'board-images');

-- Allow uploaders to delete their own uploads
create policy "owners_can_delete_board_images"
  on storage.objects for delete
  using (
    bucket_id = 'board-images'
    and auth.uid() = owner
  );
