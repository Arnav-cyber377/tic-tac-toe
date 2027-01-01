import { useState, useCallback } from 'react'
import { getLeaderboard, getGames, postGame } from '../api/gameApi'
import type { LeaderboardEntry, GameResult, Outcome, Move } from '../api/gameApi'

export function useGameApi() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [history, setHistory] = useState<GameResult[]>([])
  const [apiError, setApiError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const [lb, games] = await Promise.all([getLeaderboard(), getGames()])
      setLeaderboard(lb)
      setHistory(games)
      setApiError(null)
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'API error')
    }
  }, [])

  // No automatic mount-time fetch here — App.tsx calls refresh() once the
  // Supabase session is confirmed, avoiding an AuthSessionMissingError flash.

  const saveGame = useCallback(async (outcome: Outcome, moves: Move[]) => {
    try {
      await postGame(outcome, moves)
      await refresh()
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to save game')
    }
  }, [refresh])

  return { leaderboard, history, apiError, saveGame, refresh }
}
