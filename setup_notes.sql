-- Study Notes Feature Schema

-- Create notes table
create table if not exists study_notes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  type text check (type in ('document', 'video', 'code')) not null,
  file_url text,
  video_url text,
  file_name text,
  file_size bigint,
  file_extension text,
  course_id uuid references learning_paths(id) on delete set null,
  tags text[],
  downloads integer default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create note likes table
create table if not exists note_likes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  note_id uuid references study_notes(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, note_id)
);

-- Enable RLS
alter table study_notes enable row level security;
alter table note_likes enable row level security;

-- RLS Policies for study_notes
create policy "Anyone can view notes" on study_notes for select using (true);
create policy "Users can insert own notes" on study_notes for insert with check (auth.uid() = user_id);
create policy "Users can update own notes" on study_notes for update using (auth.uid() = user_id);
create policy "Users can delete own notes" on study_notes for delete using (auth.uid() = user_id);

-- RLS Policies for note_likes
create policy "Anyone can view likes" on note_likes for select using (true);
create policy "Users can insert own likes" on note_likes for insert with check (auth.uid() = user_id);
create policy "Users can delete own likes" on note_likes for delete using (auth.uid() = user_id);

-- Create indexes for better performance
create index if not exists study_notes_user_id_idx on study_notes(user_id);
create index if not exists study_notes_course_id_idx on study_notes(course_id);
create index if not exists study_notes_type_idx on study_notes(type);
create index if not exists study_notes_created_at_idx on study_notes(created_at desc);
create index if not exists note_likes_note_id_idx on note_likes(note_id);

-- Function to update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Trigger to auto-update updated_at
create trigger update_study_notes_updated_at before update on study_notes
  for each row execute procedure update_updated_at_column();

-- Storage bucket setup instructions:
-- 1. Go to Supabase Dashboard > Storage
-- 2. Create a new bucket named: study-notes
-- 3. Set it to Public
-- 4. Add the following MIME types to allowed:
--    - application/pdf
--    - application/msword
--    - application/vnd.openxmlformats-officedocument.wordprocessingml.document
--    - text/plain
--    - text/x-python
--    - text/x-java
--    - application/sql
--    - text/markdown
-- 5. Set max file size: 52428800 (50MB)
