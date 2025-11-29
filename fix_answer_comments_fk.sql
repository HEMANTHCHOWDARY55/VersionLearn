-- Fix answer_comments foreign key to reference profiles instead of auth.users
-- This allows PostgREST to detect the relationship for joins

-- First, drop the existing constraint. 
-- We need to know the name, but usually it's answer_comments_user_id_fkey or similar.
-- We can try to drop it by name if we know it, or just alter the column.
-- Since we defined it as: user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL
-- Postgres usually names it answer_comments_user_id_fkey.

DO $$
BEGIN
    -- Try to drop the constraint if it exists
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'answer_comments_user_id_fkey') THEN
        ALTER TABLE answer_comments DROP CONSTRAINT answer_comments_user_id_fkey;
    END IF;
END $$;

-- Now add the new constraint referencing public.profiles
ALTER TABLE answer_comments
    ADD CONSTRAINT answer_comments_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;
