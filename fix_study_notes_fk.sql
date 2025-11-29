-- Fix study_notes foreign key to reference profiles instead of auth.users
-- This allows PostgREST to detect the relationship for joins

DO $$
BEGIN
    -- Try to drop the constraint if it exists (usually named study_notes_user_id_fkey)
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'study_notes_user_id_fkey') THEN
        ALTER TABLE study_notes DROP CONSTRAINT study_notes_user_id_fkey;
    END IF;
END $$;

-- Now add the new constraint referencing public.profiles
ALTER TABLE study_notes
    ADD CONSTRAINT study_notes_user_id_fkey
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE CASCADE;
