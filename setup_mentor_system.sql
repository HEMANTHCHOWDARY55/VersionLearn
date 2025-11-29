-- ============================================
-- MENTOR SYSTEM SETUP
-- ============================================

-- Add mentor-related columns to profiles table
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS is_mentor BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS mentor_type TEXT CHECK (mentor_type IN ('teacher', 'phd_student', 'employee', NULL)),
ADD COLUMN IF NOT EXISTS mentor_expertise TEXT[],
ADD COLUMN IF NOT EXISTS mentor_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS mentor_bio TEXT,
ADD COLUMN IF NOT EXISTS mentor_experience_years INTEGER;

-- Create index for mentor queries
CREATE INDEX IF NOT EXISTS idx_profiles_is_mentor ON profiles(is_mentor) WHERE is_mentor = TRUE;

-- Update existing profiles to set is_mentor to false if NULL
UPDATE profiles SET is_mentor = FALSE WHERE is_mentor IS NULL;

COMMENT ON COLUMN profiles.is_mentor IS 'Whether the user is registered as a mentor';
COMMENT ON COLUMN profiles.mentor_type IS 'Type of mentor: teacher, phd_student, or employee';
COMMENT ON COLUMN profiles.mentor_expertise IS 'Array of expertise areas for the mentor';
COMMENT ON COLUMN profiles.mentor_verified IS 'Whether the mentor has been verified by admin';
COMMENT ON COLUMN profiles.mentor_bio IS 'Mentor-specific bio/introduction';
COMMENT ON COLUMN profiles.mentor_experience_years IS 'Years of experience in their field';
