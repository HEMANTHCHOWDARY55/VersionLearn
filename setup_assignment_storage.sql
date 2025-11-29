-- Setup Assignment Storage Bucket
-- Run this in your Supabase SQL Editor

-- Create the storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('assignment-files', 'assignment-files', true)
ON CONFLICT (id) DO NOTHING;

-- Ensure attachment_url column exists in assignment_submissions
ALTER TABLE assignment_submissions 
ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- Enable RLS on the bucket (objects table)
-- ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY; -- Skipped: Requires superuser, usually already enabled

-- Policy: Allow authenticated users to upload files
DROP POLICY IF EXISTS "Authenticated users can upload assignment files" ON storage.objects;
CREATE POLICY "Authenticated users can upload assignment files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'assignment-files' AND auth.uid() = owner);

-- Policy: Allow users to view their own files and public files
DROP POLICY IF EXISTS "Users can view assignment files" ON storage.objects;
CREATE POLICY "Users can view assignment files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'assignment-files');

-- Policy: Allow users to update/delete their own files
DROP POLICY IF EXISTS "Users can update own assignment files" ON storage.objects;
CREATE POLICY "Users can update own assignment files"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'assignment-files' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Users can delete own assignment files" ON storage.objects;
CREATE POLICY "Users can delete own assignment files"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'assignment-files' AND auth.uid() = owner);
