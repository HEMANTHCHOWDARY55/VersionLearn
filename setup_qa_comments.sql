-- Q&A Nested Replies Schema
-- Run this in your Supabase SQL Editor

-- Create answer_comments table
CREATE TABLE IF NOT EXISTS answer_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    answer_id UUID REFERENCES answers(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_answer_comments_answer_id ON answer_comments(answer_id);
CREATE INDEX idx_answer_comments_created_at ON answer_comments(created_at);

-- Enable Row Level Security
ALTER TABLE answer_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view answer comments"
    ON answer_comments FOR SELECT
    USING (true);

CREATE POLICY "Authenticated users can create comments"
    ON answer_comments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own comments"
    ON answer_comments FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own comments"
    ON answer_comments FOR DELETE
    USING (auth.uid() = user_id);

-- Trigger for notifications on answer comments
CREATE OR REPLACE FUNCTION notify_answer_comment()
RETURNS TRIGGER AS $$
BEGIN
    -- Notify the answer author if it's not them commenting
    IF NEW.user_id != (SELECT user_id FROM answers WHERE id = NEW.answer_id) THEN
        INSERT INTO notifications (user_id, type, title, message, link, question_id, answer_id)
        SELECT 
            a.user_id,
            'answer_comment',
            'New Reply to Your Answer',
            LEFT(NEW.content, 100),
            '/questions/' || a.question_id,
            a.question_id,
            NEW.answer_id
        FROM answers a
        WHERE a.id = NEW.answer_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_answer_comment
    AFTER INSERT ON answer_comments
    FOR EACH ROW
    EXECUTE FUNCTION notify_answer_comment();
