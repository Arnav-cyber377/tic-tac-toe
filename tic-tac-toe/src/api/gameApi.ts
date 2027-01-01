import { createClient } from '@supabase/supabase-js'

/* ── Shared types (single source of truth for the app) ───── */
export type Outcome = 'X' | 'O' | 'draw'

export interface Move {
  player: 'X' | 'O'
  cellIndex: number
  moveNumber: number
}

export interface GameResult {
  id: number
  outcome: Outcome
  players: ['X', 'O']
  moves: Move[]
  timestamp: string
}

export interface LeaderboardEntry {
  player: 'X' | 'O'
  wins: number
  losses: number
  draws: number
}

/* ── Supabase client ─────────────────────────────────────── */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

/* ── Row shape stored in the public.games table ──────────── */
interface GameRow {
  id: number
  user_id: string
  outcome: Outcome
  moves: Move[]
  created_at: string
}

function toResult(row: GameRow): GameResult {
  return {
    id: row.id,
    outcome: row.outcome,
    players: ['X', 'O'],
    moves: row.moves ?? [],
    timestamp: row.created_at,
  }
}

async function requireUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('Sign in to save and view your games')
  return data.user
}

/* ── API surface (same signatures the app already uses) ──── */
export async function postGame(outcome: Outcome, moves: Move[]): Promise<GameResult> {
  const user = await requireUser()
  const { data, error } = await supabase
    .from('games')
    .insert({ user_id: user.id, outcome, moves })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return toResult(data as GameRow)
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  await requireUser()
  const { data, error } = await supabase.from('games').select('outcome')
  if (error) throw new Error(error.message)

  const stats: Record<'X' | 'O', LeaderboardEntry> = {
    X: { player: 'X', wins: 0, losses: 0, draws: 0 },
    O: { player: 'O', wins: 0, losses: 0, draws: 0 },
  }
  for (const row of data as Array<{ outcome: Outcome }>) {
    if (row.outcome === 'X') {
      stats.X.wins++
      stats.O.losses++
    } else if (row.outcome === 'O') {
      stats.O.wins++
      stats.X.losses++
    } else {
      stats.X.draws++
      stats.O.draws++
    }
  }
  return [stats.X, stats.O]
}

export async function getGames(): Promise<GameResult[]> {
  await requireUser()
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data as GameRow[]).map(toResult)
}

export async function getGame(id: number): Promise<GameResult> {
  await requireUser()
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!data) throw new Error('Game not found')
  return toResult(data as GameRow)
}
