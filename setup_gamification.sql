-- Add gamification columns to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS points INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_activity_date TIMESTAMP WITH TIME ZONE;

-- Create badges table
CREATE TABLE IF NOT EXISTS badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    criteria JSONB
);

-- Create user_badges table
CREATE TABLE IF NOT EXISTS user_badges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    badge_id UUID REFERENCES badges(id) ON DELETE CASCADE,
    awarded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, badge_id)
);

-- Create challenges table
CREATE TABLE IF NOT EXISTS challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    points_reward INTEGER NOT NULL,
    start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    type TEXT NOT NULL,
    target_count INTEGER DEFAULT 1
);

-- Create user_challenges table
CREATE TABLE IF NOT EXISTS user_challenges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    challenge_id UUID REFERENCES challenges(id) ON DELETE CASCADE,
    progress INTEGER DEFAULT 0,
    completed BOOLEAN DEFAULT FALSE,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, challenge_id)
);

-- Enable RLS
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_challenges ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Public read badges" ON badges FOR SELECT USING (true);
CREATE POLICY "Public read user_badges" ON user_badges FOR SELECT USING (true);
CREATE POLICY "Public read challenges" ON challenges FOR SELECT USING (true);
CREATE POLICY "Users can view own challenge progress" ON user_challenges FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can join challenges" ON user_challenges FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own challenge progress" ON user_challenges FOR UPDATE USING (auth.uid() = user_id);

-- Functions and Triggers

-- Award points function
CREATE OR REPLACE FUNCTION award_points(target_user_id UUID, amount INTEGER)
RETURNS VOID AS $$
BEGIN
    UPDATE profiles
    SET points = COALESCE(points, 0) + amount,
        last_activity_date = NOW()
    WHERE id = target_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new answers (+10 points)
CREATE OR REPLACE FUNCTION trigger_award_points_answer()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM award_points(NEW.user_id, 10);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_answer_created ON answers;
CREATE TRIGGER on_answer_created
    AFTER INSERT ON answers
    FOR EACH ROW
    EXECUTE FUNCTION trigger_award_points_answer();

-- Trigger for new hub posts (+5 points)
CREATE OR REPLACE FUNCTION trigger_award_points_post()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM award_points(NEW.user_id, 5);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_hub_post_created ON hub_posts;
CREATE TRIGGER on_hub_post_created
    AFTER INSERT ON hub_posts
    FOR EACH ROW
    EXECUTE FUNCTION trigger_award_points_post();

-- Trigger for new notes (+15 points)
CREATE OR REPLACE FUNCTION trigger_award_points_note()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM award_points(NEW.user_id, 15);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_note_created ON study_notes;
CREATE TRIGGER on_note_created
    AFTER INSERT ON study_notes
    FOR EACH ROW
    EXECUTE FUNCTION trigger_award_points_note();

-- Get top contributors function
CREATE OR REPLACE FUNCTION get_top_contributors(limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
    id UUID,
    full_name TEXT,
    avatar_url TEXT,
    points INTEGER,
    grade TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.full_name, p.avatar_url, COALESCE(p.points, 0) as points, p.grade
    FROM profiles p
    ORDER BY COALESCE(p.points, 0) DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
