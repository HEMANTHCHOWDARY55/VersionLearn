-- Seed Badges
INSERT INTO badges (name, description, icon, color, criteria) VALUES
('First Steps', 'Complete your first lesson', 'footsteps', '#3B82F6', '{"type": "lessons", "count": 1}'),
('Homework Hero', 'Complete 5 assignments', 'book', '#10B981', '{"type": "assignments", "count": 5}'),
('Social Butterfly', 'Join 3 Hubs', 'people', '#8B5CF6', '{"type": "hubs", "count": 3}'),
('Top Contributor', 'Reach 1000 points', 'trophy', '#F59E0B', '{"type": "points", "count": 1000}'),
('Note Taker', 'Share 10 study notes', 'document-text', '#EC4899', '{"type": "notes", "count": 10}');

-- Seed Weekly Challenges
INSERT INTO challenges (title, description, points_reward, start_date, end_date, type, target_count) VALUES
('Math Problem Solving', 'Solve 5 math problems this week', 100, NOW(), NOW() + INTERVAL '2 days', 'quiz', 5),
('Science Quiz Challenge', 'Complete the Science Weekly Quiz', 150, NOW(), NOW() + INTERVAL '5 days', 'quiz', 1),
('Community Helper', 'Answer 3 questions in the Q&A section', 50, NOW(), NOW() + INTERVAL '7 days', 'participation', 3);
