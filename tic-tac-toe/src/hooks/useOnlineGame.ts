import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../api/gameApi'
import { postGame } from '../api/gameApi'
import { checkWinner } from '../ai/minimax'
import type { Cell } from '../ai/minimax'

export type MatchStatus = 'idle' | 'queuing' | 'timed_out' | 'matched' | 'finished'

export interface OnlineGameRow {
  id: string
  player_x: string
  player_o: string
  board: (string | null)[]
  current_turn: 'X' | 'O'
  status: 'active' | 'x_wins' | 'o_wins' | 'draw' | 'abandoned'
  last_move_at: string
  created_at: string
}

const ABANDON_TIMEOUT_MS = 5 * 60 * 1000  // 5 min inactive game
const SEARCH_TIMEOUT_MS  = 60 * 1000       // 60 s search timeout

export function useOnlineGame(userId: string, onGameSaved: () => void) {
  const [matchStatus, setMatchStatus] = useState<MatchStatus>('idle')
  const [game,        setGame]        = useState<OnlineGameRow | null>(null)
  const [myRole,      setMyRole]      = useState<'X' | 'O' | null>(null)
  const [error,       setError]       = useState<string | null>(null)

  const gameSaved      = useRef(false)
  const queueSub       = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const gameIncomingSub= useRef<ReturnType<typeof supabase.channel> | null>(null)
  const gameSub        = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const searchTimer    = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isQueuing      = useRef(false)   // tracks whether we are actively in the DB queue

  // ── Helpers ───────────────────────────────────────────────────────────────

  function clearSearchTimer() {
    if (searchTimer.current) {
      clearTimeout(searchTimer.current)
      searchTimer.current = null
    }
  }

  function teardownQueueChannels() {
    if (queueSub.current) {
      supabase.removeChannel(queueSub.current)
      queueSub.current = null
    }
    if (gameIncomingSub.current) {
      supabase.removeChannel(gameIncomingSub.current)
      gameIncomingSub.current = null
    }
  }

  function teardownGameChannel() {
    if (gameSub.current) {
      supabase.removeChannel(gameSub.current)
      gameSub.current = null
    }
  }

  async function removeFromQueue() {
    if (!isQueuing.current) return
    isQueuing.current = false
    await supabase.from('matchmaking_queue').delete().eq('user_id', userId)
  }

  // ── Subscribe to a specific live game row ─────────────────────────────────
  const subscribeGame = useCallback((gameId: string) => {
    teardownGameChannel()
    const ch = supabase
      .channel('online_game:' + gameId)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'online_games', filter: 'id=eq.' + gameId },
        (payload) => {
          const updated = payload.new as OnlineGameRow
          setGame(updated)
          if (updated.status !== 'active') setMatchStatus('finished')
        },
      )
      .subscribe()
    gameSub.current = ch
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Try to pair two users currently in the queue ──────────────────────────
  const tryPair = useCallback(async () => {
    const { data: rows } = await supabase
      .from('matchmaking_queue')
      .select('user_id, joined_at')
      .order('joined_at', { ascending: true })
      .limit(2)

    if (!rows || rows.length < 2) return

    const first  = rows[0].user_id as string
    const second = rows[1].user_id as string

    // Only the oldest-waiting user creates the game to avoid race-created duplicates
    if (first !== userId) return

    const [playerX, playerO] = Math.random() < 0.5 ? [first, second] : [second, first]

    const { data: newGame, error: insertErr } = await supabase
      .from('online_games')
      .insert({ player_x: playerX, player_o: playerO })
      .select()
      .single()

    if (insertErr || !newGame) return  // other client already created it — harmless

    const g = newGame as OnlineGameRow

    await supabase.from('matchmaking_queue').delete().in('user_id', [first, second])
    isQueuing.current = false
    clearSearchTimer()
    teardownQueueChannels()

    const role: 'X' | 'O' = g.player_x === userId ? 'X' : 'O'
    setMyRole(role)
    setGame(g)
    setMatchStatus('matched')
    subscribeGame(g.id)
  }, [userId, subscribeGame])

  // ── Join (or re-join) the matchmaking queue ───────────────────────────────
  const joinQueue = useCallback(async () => {
    setError(null)
    gameSaved.current = false
    clearSearchTimer()
    teardownQueueChannels()

    // Insert own row. The PK prevents duplicates — ignore the error if already present.
    await supabase.from('matchmaking_queue').upsert({ user_id: userId }, { onConflict: 'user_id' })
    isQueuing.current = true
    setMatchStatus('queuing')

    // 60-second timeout: remove from queue and flip to timed_out
    searchTimer.current = setTimeout(async () => {
      if (!isQueuing.current) return  // already matched, don't interrupt
      await removeFromQueue()
      teardownQueueChannels()
      setMatchStatus('timed_out')
    }, SEARCH_TIMEOUT_MS)

    // Watch for a new partner joining the queue.
    // The subscribe callback receives the connection status — we use it to
    // detect reconnections (SUBSCRIBED fires again after a drop/reconnect).
    const qCh = supabase
      .channel('matchmaking_queue:watch_' + userId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matchmaking_queue' },
        () => tryPair(),
      )
      .subscribe((status) => {
        // SUBSCRIBED fires on first connect and on every reconnect after a drop
        if (status === 'SUBSCRIBED' && isQueuing.current) tryPair()
      })

    queueSub.current = qCh

    // Watch for the game row being created by the OTHER player
    const gCh = supabase
      .channel('online_games:incoming_' + userId)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'online_games' },
        async (payload) => {
          const g = payload.new as OnlineGameRow
          if (g.player_x !== userId && g.player_o !== userId) return

          isQueuing.current = false
          clearSearchTimer()
          teardownQueueChannels()

          // Remove self from queue (may already be gone)
          await supabase.from('matchmaking_queue').delete().eq('user_id', userId)

          const role: 'X' | 'O' = g.player_x === userId ? 'X' : 'O'
          setMyRole(role)
          setGame(g)
          setMatchStatus('matched')
          subscribeGame(g.id)
        },
      )
      .subscribe()

    gameIncomingSub.current = gCh
  }, [userId, tryPair, subscribeGame]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cancel while queuing ──────────────────────────────────────────────────
  const leaveQueue = useCallback(async () => {
    clearSearchTimer()
    await removeFromQueue()
    teardownQueueChannels()
    setMatchStatus('idle')
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Make a move ───────────────────────────────────────────────────────────
  const makeMove = useCallback(async (index: number) => {
    if (!game || game.status !== 'active') return
    if (game.current_turn !== myRole)      return
    if (game.board[index])                 return

    // Stale-game guard: if the opponent has been silent for 5 minutes, abandon
    const staleMs = Date.now() - new Date(game.last_move_at).getTime()
    if (staleMs > ABANDON_TIMEOUT_MS) {
      await supabase.from('online_games').update({ status: 'abandoned' }).eq('id', game.id)
      return
    }

    const newBoard = [...game.board]
    newBoard[index] = myRole

    const nextTurn: 'X' | 'O' = myRole === 'X' ? 'O' : 'X'
    const boardCells = newBoard.map(c => (c === 'X' || c === 'O' ? c : null)) as Cell[]
    const result = checkWinner(boardCells)
    let newStatus: OnlineGameRow['status'] = 'active'
    if (result?.winner === 'X')              newStatus = 'x_wins'
    else if (result?.winner === 'O')         newStatus = 'o_wins'
    else if (boardCells.every(c => c !== null)) newStatus = 'draw'

    const { error: updateErr } = await supabase
      .from('online_games')
      .update({ board: newBoard, current_turn: nextTurn, status: newStatus, last_move_at: new Date().toISOString() })
      .eq('id', game.id)

    if (updateErr) setError('Move failed — please try again')
  }, [game, myRole])

  // ── Abandon an active game ────────────────────────────────────────────────
  const abandonGame = useCallback(async () => {
    if (!game || game.status !== 'active') return
    await supabase.from('online_games').update({ status: 'abandoned' }).eq('id', game.id)
    teardownGameChannel()
    setMatchStatus('idle')
  }, [game]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Save finished game to personal history ────────────────────────────────
  useEffect(() => {
    if (!game || gameSaved.current) return
    if (game.status === 'active' || game.status === 'abandoned') return
    gameSaved.current = true

    let outcome: 'X' | 'O' | 'draw'
    if      (game.status === 'x_wins') outcome = 'X'
    else if (game.status === 'o_wins') outcome = 'O'
    else                               outcome = 'draw'

    const moves = game.board
      .map((cell, idx) => cell ? { player: cell as 'X' | 'O', cellIndex: idx, moveNumber: idx + 1 } : null)
      .filter(Boolean) as { player: 'X' | 'O'; cellIndex: number; moveNumber: number }[]

    postGame(outcome, moves).then(onGameSaved).catch(() => {/* non-fatal */})
  }, [game, onGameSaved])

  // ── Full reset (return to mode selector) ─────────────────────────────────
  const reset = useCallback(() => {
    clearSearchTimer()
    teardownQueueChannels()
    teardownGameChannel()
    gameSaved.current = false
    isQueuing.current = false
    setGame(null)
    setMyRole(null)
    setMatchStatus('idle')
    setError(null)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => () => {
    clearSearchTimer()
    teardownQueueChannels()
    teardownGameChannel()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { matchStatus, game, myRole, error, joinQueue, leaveQueue, makeMove, abandonGame, reset }
}
