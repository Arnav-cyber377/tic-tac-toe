-- Game results storage, replacing the in-memory store.
-- Each finished game is stored against the authenticated player who played it.

create table public.games (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  outcome text not null check (outcome in ('X', 'O', 'draw')),
  moves jsonb not null default '[]',
  created_at timestamptz not null default now()
);

alter table public.games enable row level security;

-- Players can only write their own games.
create policy "insert own games"
  on public.games
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Players can only read their own games (history + leaderboard inputs).
create policy "select own games"
  on public.games
  for select
  to authenticated
  using (auth.uid() = user_id);
