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

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export async function postGame(outcome: Outcome, moves: Move[]): Promise<GameResult> {
  const res = await fetch(`${BASE}/api/games`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ outcome, players: ['X', 'O'] as ['X', 'O'], moves }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(err.error ?? `HTTP ${res.status}`)
  }
  return res.json()
}

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${BASE}/api/leaderboard`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function getGames(): Promise<GameResult[]> {
  const res = await fetch(`${BASE}/api/games`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function getGame(id: number): Promise<GameResult> {
  const res = await fetch(`${BASE}/api/games/${id}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(err.error ?? `HTTP ${res.status}`)
  }
  return res.json()
}
