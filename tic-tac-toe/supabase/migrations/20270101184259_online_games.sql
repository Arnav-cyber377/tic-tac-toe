-- Online multiplayer tables for random matchmaking.
-- Both tables use RLS so all access is enforced server-side.

-- ─── matchmaking_queue ──────────────────────────────────────────────────────
-- One row per waiting user. Primary key on user_id prevents duplicate entries.
create table public.matchmaking_queue (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  joined_at  timestamptz not null default now()
);

alter table public.matchmaking_queue enable row level security;

create policy "queue: insert own"
  on public.matchmaking_queue for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "queue: delete own"
  on public.matchmaking_queue for delete
  to authenticated
  using (auth.uid() = user_id);

-- All authenticated users can read the queue so they can detect a partner.
create policy "queue: read"
  on public.matchmaking_queue for select
  to authenticated
  using (true);

-- ─── online_games ───────────────────────────────────────────────────────────
-- Shared live game state. board[1..9] stores 'X', 'O', or NULL.
create table public.online_games (
  id             uuid primary key default gen_random_uuid(),
  player_x       uuid not null references auth.users(id),
  player_o       uuid not null references auth.users(id),
  board          text[] not null default array_fill(null::text, array[9]),
  current_turn   text  not null default 'X',
  status         text  not null default 'active',
  last_move_at   timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  constraint online_games_status_check
    check (status in ('active','x_wins','o_wins','draw','abandoned')),
  constraint online_games_turn_check
    check (current_turn in ('X','O'))
);

alter table public.online_games enable row level security;

-- Both players can read their own game.
create policy "online_games: players read"
  on public.online_games for select
  to authenticated
  using (auth.uid() = player_x or auth.uid() = player_o);

-- Either player can insert (the first one to arrive creates the row).
create policy "online_games: create"
  on public.online_games for insert
  to authenticated
  with check (auth.uid() = player_x or auth.uid() = player_o);

-- Player X may update only when it is X's turn and the game is active.
create policy "online_games: player_x move"
  on public.online_games for update
  to authenticated
  using  (auth.uid() = player_x and current_turn = 'X' and status = 'active')
  with check (auth.uid() = player_x);

-- Player O may update only when it is O's turn and the game is active.
create policy "online_games: player_o move"
  on public.online_games for update
  to authenticated
  using  (auth.uid() = player_o and current_turn = 'O' and status = 'active')
  with check (auth.uid() = player_o);

-- Either player can mark an active game as abandoned.
create policy "online_games: abandon"
  on public.online_games for update
  to authenticated
  using  ((auth.uid() = player_x or auth.uid() = player_o) and status = 'active')
  with check (status = 'abandoned');

-- Enable Realtime so board changes are pushed to both players instantly.
alter publication supabase_realtime add table public.online_games;
