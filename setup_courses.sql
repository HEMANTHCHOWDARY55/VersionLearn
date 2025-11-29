-- Comprehensive Setup Script for VersionLearn
-- 1. Create Tables if they don't exist
create table if not exists projects (
  id uuid default gen_random_uuid() primary key,
  path_id uuid references learning_paths(id) on delete cascade not null,
  title text not null,
  description text,
  order_index integer,
  type text check (type in ('video', 'article', 'quiz', 'project')),
  duration text,
  video_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists saved_courses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references learning_paths(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, course_id)
);

create table if not exists user_progress (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  project_id uuid references projects(id) on delete cascade not null,
  status text check (status in ('In Progress', 'Completed')) default 'Completed',
  completed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, project_id)
);

-- 2. Enable RLS
alter table projects enable row level security;
alter table saved_courses enable row level security;
alter table user_progress enable row level security;

-- 3. RLS Policies (Safe to run multiple times)
do $$
begin
  if not exists (select 1 from pg_policies where policyname = 'Public read access for projects') then
    create policy "Public read access for projects" on projects for select using (true);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'Users can view own saved courses') then
    create policy "Users can view own saved courses" on saved_courses for select using (auth.uid() = user_id);
    create policy "Users can insert own saved courses" on saved_courses for insert with check (auth.uid() = user_id);
    create policy "Users can delete own saved courses" on saved_courses for delete using (auth.uid() = user_id);
  end if;

  if not exists (select 1 from pg_policies where policyname = 'Users can view own progress') then
    create policy "Users can view own progress" on user_progress for select using (auth.uid() = user_id);
    create policy "Users can insert own progress" on user_progress for insert with check (auth.uid() = user_id);
    create policy "Users can update own progress" on user_progress for update using (auth.uid() = user_id);
  end if;
end $$;

-- 4. Insert Mock Data Subjects and Courses (Updated with Deterministic UUIDs)

-- Insert Subjects
insert into subjects (title, description, icon, color) values
('Development', 'Software development and coding.', 'code-slash', '#2563EB'),
('Data Science', 'Analyze data and build models.', 'bar-chart', '#4F46E5'),
('Design', 'Create beautiful user experiences.', 'color-palette', '#EC4899'),
('Marketing', 'Reach your audience effectively.', 'megaphone', '#10B981')
on conflict do nothing;

-- Insert Courses (Learning Paths) with Deterministic UUIDs
do $$
declare
  dev_id uuid;
  ds_id uuid;
  design_id uuid;
  mkt_id uuid;
  
  -- Define Deterministic UUIDs for Courses
  c1_id uuid := 'd1a62601-9274-4575-968c-1022017411d1'; -- React Native
  c2_id uuid := 'd1a62601-9274-4575-968c-1022017411d2'; -- Python
  c3_id uuid := 'd1a62601-9274-4575-968c-1022017411d3'; -- UI/UX
  c4_id uuid := 'd1a62601-9274-4575-968c-1022017411d4'; -- Marketing

begin
  -- Get Subject IDs
  select id into dev_id from subjects where title = 'Development' limit 1;
  select id into ds_id from subjects where title = 'Data Science' limit 1;
  select id into design_id from subjects where title = 'Design' limit 1;
  select id into mkt_id from subjects where title = 'Marketing' limit 1;

  -- Course 1: React Native Fundamentals
  insert into learning_paths (id, subject_id, title, description, difficulty, estimated_hours)
  values (c1_id, dev_id, 'React Native Fundamentals', 'Master the basics of React Native. Learn to build cross-platform mobile apps using JavaScript and React. This course covers components, navigation, styling, and state management.', 'Beginner', 12)
  on conflict (id) do update set 
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    estimated_hours = EXCLUDED.estimated_hours;
    
  -- Insert Modules/Lessons for Course 1
  delete from projects where path_id = c1_id;
  
  insert into projects (id, path_id, title, description, order_index, type, duration, video_url) values
  ('d1a62601-9274-4575-968c-102201741101', c1_id, 'Introduction to React Native', 'Getting Started', 1, 'video', '10:00', 'https://youtu.be/hn80mWvP-9g?si=b2x_yyqQmFCq5HrG'),
  ('d1a62601-9274-4575-968c-102201741102', c1_id, 'Setting up the Environment', 'Environment Setup', 2, 'video', '15 min', 'https://youtu.be/y6DwGxe2E_k?si=DaudKGE3g8qoMF0T'),
  ('d1a62601-9274-4575-968c-102201741103', c1_id, 'Your First App', 'Building the first app', 3, 'video', '30 min', 'https://youtu.be/YysKbNk1tj0?si=YTtOY6s_OLV1chlN'),
  ('d1a62601-9274-4575-968c-102201741104', c1_id, 'View, Text, and Image', 'Core Components', 4, 'video', '12:00', 'https://youtu.be/UCbRTaX6i7g?si=5Q27qD-WLdwE6yJx'),
  ('d1a62601-9274-4575-968c-102201741105', c1_id, 'Styling with Flexbox', 'Layout and Styling', 5, 'video', '20:00', 'https://youtu.be/R2eqAgR_KlU?si=y9SOcx0nDy9pdB7-'),
  ('d1a62601-9274-4575-968c-102201741106', c1_id, 'Building a Layout', 'Practical Layouts', 6, 'video', '45 min', 'https://youtu.be/Fo95XFCHEcg?si=mEmLCn5o34ekX6Kj'),
  ('d1a62601-9274-4575-968c-102201741107', c1_id, 'React Navigation Basics', 'Navigation Intro', 7, 'video', '15:00', 'https://youtu.be/OmQCU-3KPms?si=QRuOHq0KRnaqpTfL'),
  ('d1a62601-9274-4575-968c-102201741108', c1_id, 'Stack vs Tab Navigation', 'Navigation Types', 8, 'video', '10 min', 'https://youtu.be/D4XAhkjJXD4?si=GxmkEXfAGvzY2ffD');

  -- Course 2: Python for Data Science
  insert into learning_paths (id, subject_id, title, description, difficulty, estimated_hours)
  values (c2_id, ds_id, 'Python for Data Science', 'Learn Python programming specifically for Data Science. Cover libraries like NumPy, Pandas, and Matplotlib to analyze and visualize data.', 'Beginner', 15)
  on conflict (id) do update set 
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    estimated_hours = EXCLUDED.estimated_hours;

  delete from projects where path_id = c2_id;
  
  insert into projects (id, path_id, title, description, order_index, type, duration, video_url) values
  ('d1a62601-9274-4575-968c-102201741201', c2_id, 'Variables and Types', 'Python Basics', 1, 'video', '08:00', 'https://youtu.be/LKFrQXaoSMQ?si=fyw-FjtlYykpAiZU'),
  ('d1a62601-9274-4575-968c-102201741202', c2_id, 'Control Flow', 'Logic and Loops', 2, 'video', '12:00', 'https://youtu.be/Zp5MuPOtsSY?si=xPUkGVYbV2De_Kaf'),
  ('d1a62601-9274-4575-968c-102201741203', c2_id, 'DataFrames', 'Pandas Intro', 3, 'video', '20 min', 'https://youtu.be/OUnnuKHbmbU?si=0mJChmgACHQeId3P'),
  ('d1a62601-9274-4575-968c-102201741204', c2_id, 'Data Cleaning', 'Preparing Data', 4, 'video', '1h', 'https://youtu.be/Ck0QgwiCEIs?si=M2axk12y3I348kMb');

  -- Course 3: UI/UX Design Principles
  insert into learning_paths (id, subject_id, title, description, difficulty, estimated_hours)
  values (c3_id, design_id, 'UI/UX Design Principles', 'Understand the fundamentals of User Interface and User Experience design. Learn to create beautiful and functional digital products.', 'Intermediate', 10)
  on conflict (id) do update set 
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    estimated_hours = EXCLUDED.estimated_hours;

  delete from projects where path_id = c3_id;

  insert into projects (id, path_id, title, description, order_index, type, duration, video_url) values
  ('d1a62601-9274-4575-968c-102201741301', c3_id, 'Empathize and Define', 'Design Thinking', 1, 'video', '10:00', 'https://youtu.be/gHGN6hs2gZY?si=HwpiStwWw1wU1gl6'),
  ('d1a62601-9274-4575-968c-102201741302', c3_id, 'Ideation Techniques', 'Brainstorming', 2, 'video', '15 min', 'https://youtu.be/0iUH1uLJBQo?si=EChM9QVjuYYLlecg'),
  ('d1a62601-9274-4575-968c-102201741303', c3_id, 'Color Theory', 'Visual Design', 3, 'video', '14:00', 'https://youtu.be/-4lMJ4is2pE?si=MKQrABOtJNp046gP'),
  ('d1a62601-9274-4575-968c-102201741304', c3_id, 'Typography', 'Fonts and Type', 4, 'video', '12:00', 'https://youtu.be/GCluIaNmOG0?si=mWRjW4aQr1J-2ROr');

  -- Course 4: Digital Marketing Masterclass
  insert into learning_paths (id, subject_id, title, description, difficulty, estimated_hours)
  values (c4_id, mkt_id, 'Digital Marketing Masterclass', 'A comprehensive guide to modern digital marketing. SEO, Social Media, Email Marketing, and Analytics.', 'Beginner', 20)
  on conflict (id) do update set 
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    estimated_hours = EXCLUDED.estimated_hours;

  delete from projects where path_id = c4_id;

  insert into projects (id, path_id, title, description, order_index, type, duration, video_url) values
  ('d1a62601-9274-4575-968c-102201741401', c4_id, 'Keyword Research', 'SEO Basics', 1, 'video', '15:00', 'https://youtu.be/NadiT0HYt4Y?si=e_18Z3mzFxNfcg9Z'),
  ('d1a62601-9274-4575-968c-102201741402', c4_id, 'On-Page Optimization', 'SEO Advanced', 2, 'video', '20 min', 'https://youtu.be/zem1UgrI2HM?si=shBMRpE3c90Gmqqc'),
  ('d1a62601-9274-4575-968c-102201741403', c4_id, 'Content Calendar', 'Social Media', 3, 'video', '45 min', 'https://youtu.be/aksqq35XCYg?si=L0fnUNnt9ORmqHSl');

end $$;
