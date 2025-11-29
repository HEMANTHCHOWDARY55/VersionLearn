-- ============================================
-- CALENDAR TASKS TABLE SETUP
-- ============================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create calendar_tasks table
CREATE TABLE IF NOT EXISTS calendar_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    task_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    category TEXT CHECK (category IN ('work', 'personal', 'study', 'other')) DEFAULT 'personal',
    priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
    color TEXT DEFAULT '#2563EB',
    completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_calendar_tasks_user_date 
ON calendar_tasks(user_id, task_date);

CREATE INDEX IF NOT EXISTS idx_calendar_tasks_user_completed 
ON calendar_tasks(user_id, completed);

-- Enable Row Level Security
ALTER TABLE calendar_tasks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own tasks" ON calendar_tasks;
DROP POLICY IF EXISTS "Users can insert own tasks" ON calendar_tasks;
DROP POLICY IF EXISTS "Users can update own tasks" ON calendar_tasks;
DROP POLICY IF EXISTS "Users can delete own tasks" ON calendar_tasks;

-- RLS Policies: Users can only access their own tasks
CREATE POLICY "Users can view own tasks"
ON calendar_tasks FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tasks"
ON calendar_tasks FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks"
ON calendar_tasks FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own tasks"
ON calendar_tasks FOR DELETE
USING (auth.uid() = user_id);

-- ============================================
-- SAMPLE DATA FOR TESTING
-- ============================================
-- Insert sample tasks for the current user
INSERT INTO calendar_tasks (user_id, title, description, task_date, start_time, end_time, category, priority, color, completed)
SELECT 
    id,
    'Team Meeting',
    'Weekly team sync to discuss project progress and upcoming milestones',
    CURRENT_DATE,
    '09:00:00',
    '10:00:00',
    'work',
    'high',
    '#2563EB',
    false
FROM profiles
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO calendar_tasks (user_id, title, description, task_date, start_time, end_time, category, priority, color, completed)
SELECT 
    id,
    'Study Session',
    'Review React Native concepts and practice building components',
    CURRENT_DATE,
    '14:00:00',
    '16:00:00',
    'study',
    'medium',
    '#10B981',
    false
FROM profiles
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO calendar_tasks (user_id, title, description, task_date, start_time, end_time, category, priority, color, completed)
SELECT 
    id,
    'Gym Workout',
    'Cardio and strength training session',
    CURRENT_DATE + INTERVAL '1 day',
    '18:00:00',
    '19:30:00',
    'personal',
    'low',
    '#EF4444',
    false
FROM profiles
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO calendar_tasks (user_id, title, description, task_date, start_time, end_time, category, priority, color, completed)
SELECT 
    id,
    'Project Deadline',
    'Submit final version of the mobile app project',
    CURRENT_DATE + INTERVAL '3 days',
    '23:59:00',
    NULL,
    'work',
    'high',
    '#EF4444',
    false
FROM profiles
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO calendar_tasks (user_id, title, description, task_date, start_time, end_time, category, priority, color, completed)
SELECT 
    id,
    'Doctor Appointment',
    'Annual health checkup at City Hospital',
    CURRENT_DATE + INTERVAL '5 days',
    '10:30:00',
    '11:30:00',
    'personal',
    'medium',
    '#F59E0B',
    false
FROM profiles
LIMIT 1
ON CONFLICT DO NOTHING;
