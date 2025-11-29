-- Join Hubs Feature Database Schema
-- Run this script in Supabase SQL Editor

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- TABLES
-- =============================================

-- Hubs table
CREATE TABLE IF NOT EXISTS hubs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT UNIQUE NOT NULL,
    description TEXT,
    subject TEXT,
    category TEXT NOT NULL,
    cover_image_url TEXT,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    member_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true
);

-- Hub members table
CREATE TABLE IF NOT EXISTS hub_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hub_id UUID REFERENCES hubs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_read_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(hub_id, user_id)
);

-- Hub posts table
CREATE TABLE IF NOT EXISTS hub_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hub_id UUID REFERENCES hubs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    link_url TEXT,
    is_pinned BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    likes_count INTEGER DEFAULT 0,
    comments_count INTEGER DEFAULT 0
);

-- Hub post likes table
CREATE TABLE IF NOT EXISTS hub_post_likes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID REFERENCES hub_posts(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(post_id, user_id)
);

-- Hub comments table
CREATE TABLE IF NOT EXISTS hub_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID REFERENCES hub_posts(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Hub messages table (for group chat)
CREATE TABLE IF NOT EXISTS hub_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hub_id UUID REFERENCES hubs(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INDEXES
-- =============================================

CREATE INDEX IF NOT EXISTS idx_hub_members_hub_id ON hub_members(hub_id);
CREATE INDEX IF NOT EXISTS idx_hub_members_user_id ON hub_members(user_id);
CREATE INDEX IF NOT EXISTS idx_hub_posts_hub_id ON hub_posts(hub_id);
CREATE INDEX IF NOT EXISTS idx_hub_posts_created_at ON hub_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hub_post_likes_post_id ON hub_post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_hub_comments_post_id ON hub_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_hub_messages_hub_id ON hub_messages(hub_id);
CREATE INDEX IF NOT EXISTS idx_hub_messages_created_at ON hub_messages(created_at DESC);

-- =============================================
-- TRIGGERS
-- =============================================

-- Function to update member count
CREATE OR REPLACE FUNCTION update_hub_member_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE hubs SET member_count = member_count + 1 WHERE id = NEW.hub_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE hubs SET member_count = member_count - 1 WHERE id = OLD.hub_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_hub_member_count
AFTER INSERT OR DELETE ON hub_members
FOR EACH ROW EXECUTE FUNCTION update_hub_member_count();

-- Function to update post likes count
CREATE OR REPLACE FUNCTION update_post_likes_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE hub_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE hub_posts SET likes_count = likes_count - 1 WHERE id = OLD.post_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_post_likes_count
AFTER INSERT OR DELETE ON hub_post_likes
FOR EACH ROW EXECUTE FUNCTION update_post_likes_count();

-- Function to update post comments count
CREATE OR REPLACE FUNCTION update_post_comments_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE hub_posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE hub_posts SET comments_count = comments_count - 1 WHERE id = OLD.post_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_post_comments_count
AFTER INSERT OR DELETE ON hub_comments
FOR EACH ROW EXECUTE FUNCTION update_post_comments_count();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_hub_posts_updated_at
BEFORE UPDATE ON hub_posts
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_hub_comments_updated_at
BEFORE UPDATE ON hub_comments
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trigger_update_hub_messages_updated_at
BEFORE UPDATE ON hub_messages
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================

-- Enable RLS
ALTER TABLE hubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE hub_messages ENABLE ROW LEVEL SECURITY;

-- Hubs policies
CREATE POLICY "Hubs are viewable by everyone"
    ON hubs FOR SELECT
    USING (is_active = true);

CREATE POLICY "Authenticated users can create hubs"
    ON hubs FOR INSERT
    WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Hub creators can update their hubs"
    ON hubs FOR UPDATE
    USING (auth.uid() = created_by);

-- Hub members policies
CREATE POLICY "Hub members are viewable by authenticated users"
    ON hub_members FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can join hubs"
    ON hub_members FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave hubs"
    ON hub_members FOR DELETE
    USING (auth.uid() = user_id);

-- Hub posts policies
CREATE POLICY "Hub posts are viewable by hub members"
    ON hub_posts FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM hub_members
            WHERE hub_members.hub_id = hub_posts.hub_id
            AND hub_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Hub members can create posts"
    ON hub_posts FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM hub_members
            WHERE hub_members.hub_id = hub_posts.hub_id
            AND hub_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own posts"
    ON hub_posts FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own posts"
    ON hub_posts FOR DELETE
    USING (auth.uid() = user_id);

-- Hub post likes policies
CREATE POLICY "Post likes are viewable by hub members"
    ON hub_post_likes FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM hub_posts hp
            JOIN hub_members hm ON hp.hub_id = hm.hub_id
            WHERE hp.id = hub_post_likes.post_id
            AND hm.user_id = auth.uid()
        )
    );

CREATE POLICY "Hub members can like posts"
    ON hub_post_likes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike posts"
    ON hub_post_likes FOR DELETE
    USING (auth.uid() = user_id);

-- Hub comments policies
CREATE POLICY "Comments are viewable by hub members"
    ON hub_comments FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM hub_posts hp
            JOIN hub_members hm ON hp.hub_id = hm.hub_id
            WHERE hp.id = hub_comments.post_id
            AND hm.user_id = auth.uid()
        )
    );

CREATE POLICY "Hub members can comment on posts"
    ON hub_comments FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM hub_posts hp
            JOIN hub_members hm ON hp.hub_id = hm.hub_id
            WHERE hp.id = hub_comments.post_id
            AND hm.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own comments"
    ON hub_comments FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
    ON hub_comments FOR DELETE
    USING (auth.uid() = user_id);

-- Hub messages policies (for group chat)
CREATE POLICY "Messages are viewable by hub members"
    ON hub_messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM hub_members
            WHERE hub_members.hub_id = hub_messages.hub_id
            AND hub_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Hub members can send messages"
    ON hub_messages FOR INSERT
    WITH CHECK (
        auth.uid() = user_id
        AND EXISTS (
            SELECT 1 FROM hub_members
            WHERE hub_members.hub_id = hub_messages.hub_id
            AND hub_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own messages"
    ON hub_messages FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own messages"
    ON hub_messages FOR DELETE
    USING (auth.uid() = user_id);

-- =============================================
-- SEED DATA
-- =============================================

-- Insert sample hubs
INSERT INTO hubs (name, description, subject, category, is_active) VALUES
('Computer Science Hub', 'Discuss algorithms, data structures, and programming concepts', 'Computer Science', 'Technology', true),
('Mathematics Study Group', 'Help each other with calculus, algebra, and statistics', 'Mathematics', 'Science', true),
('Web Development Community', 'Share tips, resources, and projects related to web development', 'Web Development', 'Technology', true),
('Data Science & AI', 'Explore machine learning, data analysis, and artificial intelligence', 'Data Science', 'Technology', true),
('Business & Entrepreneurship', 'Discuss business strategies, startups, and entrepreneurship', 'Business', 'Business', true),
('Physics & Engineering', 'Study physics concepts and engineering principles together', 'Physics', 'Science', true)
ON CONFLICT (name) DO NOTHING;
