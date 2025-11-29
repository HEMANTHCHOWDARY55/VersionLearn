-- Assignments Feature Database Schema
-- This script creates tables for assignments, submissions, and storage configuration

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ASSIGNMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    course_id UUID REFERENCES learning_paths(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    due_date TIMESTAMP WITH TIME ZONE NOT NULL,
    total_points INTEGER DEFAULT 100,
    attachment_url TEXT,
    created_by UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- ASSIGNMENT SUBMISSIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS assignment_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    submission_text TEXT,
    attachment_url TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    grade INTEGER,
    feedback TEXT,
    graded_at TIMESTAMP WITH TIME ZONE,
    graded_by UUID REFERENCES profiles(id),
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'graded')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(assignment_id, user_id)
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_assignments_course_id ON assignments(course_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON assignment_submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON assignment_submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON assignment_submissions(status);

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;

-- Assignments policies
DROP POLICY IF EXISTS "Assignments are viewable by authenticated users" ON assignments;
CREATE POLICY "Assignments are viewable by authenticated users"
    ON assignments FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Assignments can be created by authenticated users" ON assignments;
CREATE POLICY "Assignments can be created by authenticated users"
    ON assignments FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Assignments can be updated by creator" ON assignments;
CREATE POLICY "Assignments can be updated by creator"
    ON assignments FOR UPDATE
    TO authenticated
    USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Assignments can be deleted by creator" ON assignments;
CREATE POLICY "Assignments can be deleted by creator"
    ON assignments FOR DELETE
    TO authenticated
    USING (auth.uid() = created_by);

-- Submission policies
DROP POLICY IF EXISTS "Users can view their own submissions" ON assignment_submissions;
CREATE POLICY "Users can view their own submissions"
    ON assignment_submissions FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id OR auth.uid() IN (
        SELECT created_by FROM assignments WHERE id = assignment_id
    ));

DROP POLICY IF EXISTS "Users can create their own submissions" ON assignment_submissions;
CREATE POLICY "Users can create their own submissions"
    ON assignment_submissions FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own submissions" ON assignment_submissions;
CREATE POLICY "Users can update their own submissions"
    ON assignment_submissions FOR UPDATE
    TO authenticated
    USING (auth.uid() = user_id OR auth.uid() IN (
        SELECT created_by FROM assignments WHERE id = assignment_id
    ));

DROP POLICY IF EXISTS "Users can delete their own submissions" ON assignment_submissions;
CREATE POLICY "Users can delete their own submissions"
    ON assignment_submissions FOR DELETE
    TO authenticated
    USING (auth.uid() = user_id);

-- ============================================
-- STORAGE BUCKET SETUP
-- ============================================
-- Note: Run this in Supabase Storage UI or via SQL:
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('assignment-files', 'assignment-files', false);

-- Storage policies for assignment-files bucket
-- These should be created in Supabase Dashboard → Storage → assignment-files → Policies

-- ============================================
-- SAMPLE DATA
-- ============================================
-- Insert sample assignments for testing
INSERT INTO assignments (course_id, title, description, due_date, total_points, created_by)
SELECT 
    lp.id,
    'Introduction to ' || lp.title,
    'Complete the introductory assignment for ' || lp.title || '. This assignment will test your understanding of the basic concepts.',
    NOW() + INTERVAL '7 days',
    100,
    (SELECT id FROM profiles LIMIT 1)
FROM learning_paths lp
WHERE lp.title IN ('React Native Fundamentals', 'Python for Data Science', 'UI/UX Design Principles')
ON CONFLICT DO NOTHING;

INSERT INTO assignments (course_id, title, description, due_date, total_points, created_by)
SELECT 
    lp.id,
    'Midterm Project - ' || lp.title,
    'Complete the midterm project for ' || lp.title || '. This is a comprehensive assignment covering all topics from the first half of the course.',
    NOW() + INTERVAL '14 days',
    200,
    (SELECT id FROM profiles LIMIT 1)
FROM learning_paths lp
WHERE lp.title IN ('React Native Fundamentals', 'Python for Data Science')
ON CONFLICT DO NOTHING;

INSERT INTO assignments (course_id, title, description, due_date, total_points, created_by)
SELECT 
    lp.id,
    'Final Exam Preparation',
    'Prepare for the final exam by completing this comprehensive review assignment.',
    NOW() + INTERVAL '21 days',
    150,
    (SELECT id FROM profiles LIMIT 1)
FROM learning_paths lp
WHERE lp.title IN ('Python for Data Science', 'Digital Marketing Masterclass')
ON CONFLICT DO NOTHING;
