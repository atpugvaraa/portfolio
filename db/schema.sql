-- Everything lives in its own schema, so nothing else in the database is touched.
create schema if not exists portfolio;

create table if not exists portfolio.now_playing (
  id integer primary key default 1 check (id = 1),
  title text not null, artist text not null, album text, artwork_url text,
  playing boolean not null, ends_at timestamptz not null, updated_at timestamptz not null default now()
);
create table if not exists portfolio.thoughts (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  kind text not null default 'thought' check (kind in ('idea', 'thought', 'deep')),
  from_id uuid references portfolio.thoughts (id) on delete set null, -- the thought this one jumped from
  created_at timestamptz not null default now()
);
create table if not exists portfolio.comments (
  id uuid primary key default gen_random_uuid(),
  thought_id uuid not null references portfolio.thoughts (id) on delete cascade,
  name text, body text not null,
  status text not null default 'pending' check (status in ('pending', 'shown', 'hidden')),
  reply text, replied_at timestamptz,
  sender text not null, created_at timestamptz not null default now()
);
create index if not exists comments_by_thought on portfolio.comments (thought_id, created_at);
create index if not exists comments_by_sender on portfolio.comments (sender, created_at);

-- Only the server's own connection reads these. With no policies, any other role sees nothing.
alter table portfolio.now_playing enable row level security;
alter table portfolio.thoughts enable row level security;
alter table portfolio.comments enable row level security;
