-- Notifications System Setup
-- Run this in your Supabase SQL Editor

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL, -- 'answer', 'comment', 'hub_post', 'hub_comment', 'assignment', 'mention'
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link TEXT, -- Deep link to relevant content
    read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Reference IDs for different notification types
    question_id UUID REFERENCES questions(id) ON DELETE CASCADE,
    answer_id UUID REFERENCES answers(id) ON DELETE CASCADE,
    hub_id UUID REFERENCES hubs(id) ON DELETE CASCADE,
    post_id UUID REFERENCES hub_posts(id) ON DELETE CASCADE,
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX idx_notifications_type ON notifications(type);

-- Enable Row Level Security
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own notifications"
    ON notifications FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
    ON notifications FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications"
    ON notifications FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================
-- TRIGGER FUNCTIONS
-- ============================================

-- 1. Notify when someone answers your question
CREATE OR REPLACE FUNCTION notify_new_answer()
RETURNS TRIGGER AS $$
BEGIN
    -- Only notify if it's not the question author answering their own question
    IF NEW.user_id != (SELECT user_id FROM questions WHERE id = NEW.question_id) THEN
        INSERT INTO notifications (user_id, type, title, message, link, question_id, answer_id)
        SELECT 
            q.user_id,
            'answer',
            'New Answer to Your Question',
            'Someone answered: ' || LEFT(q.title, 50) || '...',
            '/questions/' || NEW.question_id,
            NEW.question_id,
            NEW.id
        FROM questions q
        WHERE q.id = NEW.question_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_new_answer
    AFTER INSERT ON answers
    FOR EACH ROW
    EXECUTE FUNCTION notify_new_answer();

-- 2. Notify hub members of new posts
CREATE OR REPLACE FUNCTION notify_hub_post()
RETURNS TRIGGER AS $$
BEGIN
    -- Notify all hub members except the post author
    INSERT INTO notifications (user_id, type, title, message, link, hub_id, post_id)
    SELECT 
        hm.user_id,
        'hub_post',
        'New Post in ' || h.name,
        LEFT(NEW.content, 100),
        '/hubs/' || NEW.hub_id,
        NEW.hub_id,
        NEW.id
    FROM hub_members hm
    JOIN hubs h ON h.id = hm.hub_id
    WHERE hm.hub_id = NEW.hub_id 
    AND hm.user_id != NEW.user_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_hub_post
    AFTER INSERT ON hub_posts
    FOR EACH ROW
    EXECUTE FUNCTION notify_hub_post();

-- 3. Notify post author of new comments
CREATE OR REPLACE FUNCTION notify_hub_comment()
RETURNS TRIGGER AS $$
BEGIN
    -- Only notify if commenter is not the post author
    IF NEW.user_id != (SELECT user_id FROM hub_posts WHERE id = NEW.post_id) THEN
        INSERT INTO notifications (user_id, type, title, message, link, hub_id, post_id)
        SELECT 
            hp.user_id,
            'hub_comment',
            'New Comment on Your Post',
            LEFT(NEW.content, 100),
            '/hubs/' || hp.hub_id,
            hp.hub_id,
            NEW.post_id
        FROM hub_posts hp
        WHERE hp.id = NEW.post_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_notify_hub_comment
    AFTER INSERT ON hub_comments
    FOR EACH ROW
    EXECUTE FUNCTION notify_hub_comment();

-- 4. Notify of assignment deadlines (24 hours before)
-- This would typically be run by a cron job, but here's the function
CREATE OR REPLACE FUNCTION notify_assignment_deadline()
RETURNS void AS $$
BEGIN
    INSERT INTO notifications (user_id, type, title, message, link, assignment_id)
    SELECT 
        ce.user_id,
        'assignment',
        'Assignment Due Soon',
        a.title || ' is due in 24 hours!',
        '/assignment/' || a.id,
        a.id
    FROM assignments a
    JOIN course_enrollments ce ON ce.course_id = a.course_id
    WHERE a.due_date BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
    AND a.due_date > NOW()
    AND NOT EXISTS (
        -- Don't notify if already submitted
        SELECT 1 FROM assignment_submissions asub
        WHERE asub.assignment_id = a.id AND asub.user_id = ce.user_id
    )
    AND NOT EXISTS (
        -- Don't notify if already notified
        SELECT 1 FROM notifications n
        WHERE n.assignment_id = a.id 
        AND n.user_id = ce.user_id 
        AND n.type = 'assignment'
        AND n.created_at > NOW() - INTERVAL '24 hours'
    );
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to mark all notifications as read
CREATE OR REPLACE FUNCTION mark_all_notifications_read(p_user_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE notifications
    SET read = TRUE
    WHERE user_id = p_user_id AND read = FALSE;
END;
$$ LANGUAGE plpgsql;

-- Function to get unread count
CREATE OR REPLACE FUNCTION get_unread_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN (SELECT COUNT(*) FROM notifications WHERE user_id = p_user_id AND read = FALSE);
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- CLEANUP
-- ============================================

-- Function to delete old read notifications (optional, run periodically)
CREATE OR REPLACE FUNCTION cleanup_old_notifications()
RETURNS void AS $$
BEGIN
    DELETE FROM notifications
    WHERE read = TRUE 
    AND created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT ALL ON notifications TO authenticated;
GRANT EXECUTE ON FUNCTION mark_all_notifications_read TO authenticated;
GRANT EXECUTE ON FUNCTION get_unread_count TO authenticated;
