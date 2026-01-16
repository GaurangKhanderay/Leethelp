-- LeetHelp Production Database Schema
-- Run this in your Supabase SQL editor

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Profiles table (extends auth.users)
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  display_name text,
  photo_url text,
  timezone text default 'UTC',
  preferences jsonb default '{}'::jsonb
);

-- Problems library (seed with LeetCode problems)
create table public.problems (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  slug text unique not null,        -- e.g. "two-sum"
  title text not null,
  difficulty text check (difficulty in ('Easy','Medium','Hard')),
  url text,
  tags text[] default '{}',
  constraints jsonb default '{}'::jsonb
);

-- User events (attempts, solves, hints)
create table public.events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_id uuid references public.problems(id) on delete set null,
  problem_slug text not null,
  event_type text not null check (event_type in ('attempt','solve','hint')),
  metadata jsonb default '{}'::jsonb,
  source text default 'extension' check (source in ('extension','web','api'))
);

-- Daily aggregates for fast dashboard queries
create table public.daily_user_stats (
  user_id uuid not null,
  day date not null,
  attempted int not null default 0,
  solved int not null default 0,
  hints int not null default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  primary key (user_id, day)
);

-- User streaks and achievements
create table public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_type text not null,
  achieved_at timestamptz default now(),
  metadata jsonb default '{}'::jsonb,
  unique(user_id, achievement_type)
);

-- Indexes for performance
create index events_user_created_idx on public.events (user_id, created_at desc);
create index events_problem_idx on public.events (problem_slug);
create index events_type_idx on public.events (event_type);
create index daily_stats_user_day_idx on public.daily_user_stats (user_id, day desc);
create index problems_slug_idx on public.problems (slug);
create index problems_difficulty_idx on public.problems (difficulty);

-- Row Level Security (RLS) policies
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.daily_user_stats enable row level security;
alter table public.user_achievements enable row level security;

-- Users can only see their own data
create policy "users can see their profile" on public.profiles
  for all using (auth.uid() = user_id);

create policy "users manage their events" on public.events
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users see their daily stats" on public.daily_user_stats
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users see their achievements" on public.user_achievements
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Problems are public (read-only for users)
create policy "problems are public" on public.problems
  for select using (true);

-- Functions for daily aggregation
create or replace function update_daily_stats()
returns trigger as $$
begin
  insert into public.daily_user_stats (user_id, day, attempted, solved, hints)
  values (
    new.user_id,
    new.created_at::date,
    case when new.event_type = 'attempt' then 1 else 0 end,
    case when new.event_type = 'solve' then 1 else 0 end,
    case when new.event_type = 'hint' then 1 else 0 end
  )
  on conflict (user_id, day) do update set
    attempted = daily_user_stats.attempted + case when new.event_type = 'attempt' then 1 else 0 end,
    solved = daily_user_stats.solved + case when new.event_type = 'solve' then 1 else 0 end,
    hints = daily_user_stats.hints + case when new.event_type = 'hint' then 1 else 0 end,
    updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Trigger to auto-update daily stats
create trigger update_daily_stats_trigger
  after insert on public.events
  for each row execute function update_daily_stats();

-- Function to get user totals
create or replace function get_user_totals(user_uuid uuid)
returns table(attempted bigint, solved bigint, hints bigint) as $$
begin
  return query
  select 
    coalesce(sum(case when event_type = 'attempt' then 1 else 0 end), 0) as attempted,
    coalesce(sum(case when event_type = 'solve' then 1 else 0 end), 0) as solved,
    coalesce(sum(case when event_type = 'hint' then 1 else 0 end), 0) as hints
  from public.events
  where user_id = user_uuid;
end;
$$ language plpgsql security definer;

-- Seed some common LeetCode problems
insert into public.problems (slug, title, difficulty, url, tags) values
('two-sum', 'Two Sum', 'Easy', 'https://leetcode.com/problems/two-sum/', array['array', 'hash-table']),
('add-two-numbers', 'Add Two Numbers', 'Medium', 'https://leetcode.com/problems/add-two-numbers/', array['linked-list', 'math']),
('longest-substring-without-repeating-characters', 'Longest Substring Without Repeating Characters', 'Medium', 'https://leetcode.com/problems/longest-substring-without-repeating-characters/', array['hash-table', 'string', 'sliding-window']),
('median-of-two-sorted-arrays', 'Median of Two Sorted Arrays', 'Hard', 'https://leetcode.com/problems/median-of-two-sorted-arrays/', array['array', 'binary-search', 'divide-and-conquer']),
('longest-palindromic-substring', 'Longest Palindromic Substring', 'Medium', 'https://leetcode.com/problems/longest-palindromic-substring/', array['string', 'dynamic-programming']);

-- Grant necessary permissions
grant usage on schema public to authenticated;
grant all on public.profiles to authenticated;
grant all on public.events to authenticated;
grant all on public.daily_user_stats to authenticated;
grant all on public.user_achievements to authenticated;
grant select on public.problems to authenticated;
