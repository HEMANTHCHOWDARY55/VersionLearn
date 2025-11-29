-- Course Reviews Schema

-- Create reviews table
create table if not exists course_reviews (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  course_id uuid references learning_paths(id) on delete cascade not null,
  rating integer check (rating >= 1 and rating <= 5) not null,
  review_text text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, course_id)
);

-- Enable RLS
alter table course_reviews enable row level security;

-- RLS Policies
create policy "Anyone can view reviews" on course_reviews for select using (true);
create policy "Users can insert own reviews" on course_reviews for insert with check (auth.uid() = user_id);
create policy "Users can update own reviews" on course_reviews for update using (auth.uid() = user_id);
create policy "Users can delete own reviews" on course_reviews for delete using (auth.uid() = user_id);
