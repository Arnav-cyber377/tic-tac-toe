import { useState, useRef, useEffect, memo } from 'react'
import type { Session } from '@supabase/supabase-js'
import './App.css'
import type { Move } from './api/gameApi'
import { supabase } from './api/gameApi'
import { useGameApi } from './hooks/useGameApi'
import Leaderboard from './components/Leaderboard'
import GameHistory from './components/GameHistory'
import Auth from './components/Auth'
import OnlineGame from './components/OnlineGame'
import { checkWinner, getBestMove } from './ai/minimax'
import type { Cell } from './ai/minimax'

type GameMode = 'two-player' | 'vs-ai' | 'online'

const MarkX = memo(function MarkX() {
  return (
    <svg className="mark mark-x" viewBox="0 0 58 58" aria-hidden="true">
      <line x1="12" y1="12" x2="46" y2="46" />
      <line x1="46" y1="12" x2="12" y2="46" />
    </svg>
  )
})

const MarkO = memo(function MarkO() {
  return (
    <svg className="mark mark-o" viewBox="0 0 58 58" aria-hidden="true">
      <circle cx="29" cy="29" r="17" />
    </svg>
  )
})

interface ModeSelectorProps {
  onSelect: (m: GameMode) => void
  isGuest: boolean
  onSignIn: () => void
}

function ModeSelector({ onSelect, isGuest, onSignIn }: ModeSelectorProps) {
  return (
    <main className="mode-wrap">
      <div className="mode-card">
        <h1 className="auth-title">X vs O</h1>
        <p className="auth-subtitle">Choose a game mode</p>

        <button type="button" className="mode-btn mode-btn-two"
          onClick={() => onSelect('two-player')}
          aria-label="Play Two Player mode on this device">
          <span className="mode-btn-icon">
            <span className="title-x">X</span>
            <span className="mode-vs">vs</span>
            <span className="title-o">O</span>
          </span>
          <span className="mode-btn-label">Two Player</span>
          <span className="mode-btn-sub">Same device, take turns</span>
        </button>

        <button type="button" className="mode-btn mode-btn-ai"
          onClick={() => onSelect('vs-ai')}
          aria-label="Play against the AI">
          <span className="mode-btn-icon">
            <span className="title-x">X</span>
            <span className="mode-vs">vs</span>
            <span className="mode-ai-label">AI</span>
          </span>
          <span className="mode-btn-label">Player vs AI</span>
          <span className="mode-btn-sub">You play X — computer plays O</span>
        </button>

        {isGuest ? (
          <button type="button" className="mode-btn mode-btn-online mode-btn-locked"
            onClick={onSignIn}
            aria-label="Sign in required to play online">
            <span className="mode-btn-icon">
              <span className="title-x">X</span>
              <span className="mode-vs">vs</span>
              <span className="mode-online-label">?</span>
            </span>
            <span className="mode-btn-label">Play Online</span>
            <span className="mode-btn-sub mode-btn-sub-lock">Sign in to unlock</span>
          </button>
        ) : (
          <button type="button" className="mode-btn mode-btn-online"
            onClick={() => onSelect('online')}
            aria-label="Play online against a random opponent">
            <span className="mode-btn-icon">
              <span className="title-x">X</span>
              <span className="mode-vs">vs</span>
              <span className="mode-online-label">?</span>
            </span>
            <span className="mode-btn-label">Play Online</span>
            <span className="mode-btn-sub">Random matchmaking</span>
          </button>
        )}
      </div>
    </main>
  )
}

export default function App() {
  const [session, setSession]   = useState<Session | null>(null)
  const [isGuest, setIsGuest]   = useState(false)
  const [gameMode, setGameMode] = useState<GameMode | null>(null)
  const [board, setBoard]       = useState<Cell[]>(Array(9).fill(null))
  const [isXTurn, setIsXTurn]   = useState(true)
  const [moves, setMoves]       = useState<Move[]>([])
  const [showError, setShowError] = useState(true)
  const [markKeys, setMarkKeys] = useState<number[]>(Array(9).fill(0))
  const [aiThinking, setAiThinking] = useState(false)

  const { leaderboard, history, apiError, saveGame, refresh } = useGameApi()
  const submitted = useRef(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      // When a guest signs in, clear guest mode
      if (s) setIsGuest(false)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => { if (session) refresh() }, [session, refresh])

  const result  = checkWinner(board)
  const winner  = result?.winner ?? null
  const winLine = result?.line ?? []
  const isDraw  = !winner && board.every(c => c !== null)
  const isOver  = !!winner || isDraw

  useEffect(() => { if (apiError) setShowError(true) }, [apiError])

  // Only save games for signed-in users
  useEffect(() => {
    if ((winner || isDraw) && !submitted.current && session) {
      submitted.current = true
      saveGame(winner ?? 'draw', moves)
    } else if ((winner || isDraw) && !submitted.current) {
      submitted.current = true  // mark done so it doesn't retry on re-render
    }
  }, [winner, isDraw]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (gameMode !== 'vs-ai' || isXTurn || isOver) return
    setAiThinking(true)
    const snapshot = board.slice() as Cell[]
    const timer = setTimeout(() => {
      const idx = getBestMove(snapshot)
      setMoves(prev => [...prev, { player: 'O', cellIndex: idx, moveNumber: prev.length + 1 }])
      setMarkKeys(prev => { const k = [...prev]; k[idx] = k[idx] + 1; return k })
      setBoard(prev => { const n = prev.slice() as Cell[]; n[idx] = 'O'; return n })
      setIsXTurn(true)
      setAiThinking(false)
    }, 420)
    return () => { clearTimeout(timer); setAiThinking(false) }
  }, [gameMode, isXTurn, isOver, board]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleClick(index: number) {
    if (board[index] || isOver) return
    if (gameMode === 'vs-ai' && (!isXTurn || aiThinking)) return
    const player: Cell = isXTurn ? 'X' : 'O'
    setMoves(prev => [...prev, { player, cellIndex: index, moveNumber: prev.length + 1 }])
    setMarkKeys(prev => { const k = [...prev]; k[index] = k[index] + 1; return k })
    const next = board.slice() as Cell[]
    next[index] = player
    setBoard(next)
    setIsXTurn(!isXTurn)
  }

  function handleReset() {
    setBoard(Array(9).fill(null))
    setIsXTurn(true)
    setMoves([])
    setMarkKeys(Array(9).fill(0))
    submitted.current = false
    setAiThinking(false)
  }

  function handleChangeMode() { handleReset(); setGameMode(null) }
  function handleGuestPlay()  { setIsGuest(true); setGameMode(null) }
  function handleSignIn()     { setIsGuest(false); setGameMode(null) }

  const isAiTurn = gameMode === 'vs-ai' && !isXTurn && !isOver
  let pillText = ''
  let pillClass = ''
  if (winner) {
    const label = gameMode === 'vs-ai' ? (winner === 'X' ? 'You win!' : 'AI wins') : winner + ' wins'
    pillText = label
    pillClass = 'turn-pill turn-' + winner.toLowerCase() + ' turn-win'
  } else if (isDraw) {
    pillText = 'Draw'
    pillClass = 'turn-pill turn-draw turn-win'
  } else if (isAiTurn) {
    pillText = 'AI thinking...'
    pillClass = 'turn-pill turn-o turn-thinking'
  } else {
    pillText = gameMode === 'vs-ai' && isXTurn ? 'Your turn' : (isXTurn ? 'X' : 'O') + ' to move'
    pillClass = 'turn-pill turn-' + (isXTurn ? 'x' : 'o')
  }

  const rimClass = isOver ? 'rim-done' : isXTurn ? 'rim-x' : 'rim-o'
  const cellDisabled = (cell: Cell) =>
    !!cell || isOver || (gameMode === 'vs-ai' && (!isXTurn || aiThinking))

  // Auth gate — bypassed for guests
  if (!session && !isGuest) return <Auth onGuest={handleGuestPlay} />

  // Mode selector — online button locked for guests
  if (!gameMode) return (
    <ModeSelector
      onSelect={(m) => { handleReset(); setGameMode(m) }}
      isGuest={isGuest}
      onSignIn={handleSignIn}
    />
  )

  // Online mode requires a real session
  if (gameMode === 'online' && session) {
    return (
      <OnlineGame
        userId={session.user.id}
        onChangeMode={handleChangeMode}
        onGameSaved={refresh}
        leaderboard={leaderboard}
        history={history}
        apiError={apiError}
      />
    )
  }

  // Fallback: if somehow online was selected as guest, redirect to mode selector
  if (gameMode === 'online') {
    handleChangeMode()
    return null
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="title">
          <span className="title-player title-x">X</span>
          <span className="title-sep">vs</span>
          {gameMode === 'vs-ai'
            ? <span className="title-player title-o" style={{ fontFamily: 'Rajdhani, system-ui, sans-serif' }}>AI</span>
            : <span className="title-player title-o">O</span>
          }
        </h1>
        <div className={pillClass} role="status" aria-live="polite">
          {!isOver && !isAiTurn && <span className="turn-pill-dot" aria-hidden="true" />}
          {isAiTurn && <span className="turn-pill-dot thinking-dot" aria-hidden="true" />}
          {pillText}
        </div>
      </header>

      {/* Account bar — different for guest vs signed-in */}
      <div className="account-bar">
        {isGuest ? (
          <>
            <span className="account-email guest-label">Playing as Guest</span>
            <button type="button" className="signout-btn"
              onClick={handleSignIn}
              aria-label="Sign in to save your scores and play online">
              Sign in
            </button>
          </>
        ) : (
          <>
            <span className="account-email">{session?.user.email}</span>
            <button type="button" className="signout-btn"
              onClick={() => supabase.auth.signOut()}
              aria-label="Sign out of your account">Sign out</button>
          </>
        )}
      </div>

      {apiError && showError && !isGuest && (
        <div className="error-area">
          <div className="api-error" role="alert">
            {apiError}
            <button type="button" className="api-error-close"
              onClick={() => setShowError(false)} aria-label="Dismiss error">x</button>
          </div>
        </div>
      )}

      <div className="game-col">
        <div className={'board-wrap ' + rimClass}>
          <div className="board" role="group" aria-label="Game board" aria-busy={aiThinking}>
            {board.map((cell, i) => {
              const isWin = winLine.includes(i)
              const disabled = cellDisabled(cell)
              const isEmpty = !cell && !isOver && !(gameMode === 'vs-ai' && !isXTurn)
              return (
                <button key={i} type="button"
                  className={['cell', isWin ? 'cell-win' : '', isEmpty ? 'cell-hoverable' : ''].join(' ').trim()}
                  style={isEmpty ? { color: 'var(--x)' } : undefined}
                  onClick={() => handleClick(i)} disabled={disabled}
                  aria-label={cell ? cell + ', cell ' + (i+1) + (isWin ? ', winning' : '') : 'Cell ' + (i+1) + ', empty'}>
                  {cell === 'X' && <MarkX key={markKeys[i]} />}
                  {cell === 'O' && <MarkO key={markKeys[i]} />}
                </button>
              )
            })}
          </div>
        </div>
        <div className="move-counter" aria-live="polite">
          Move <span className="move-counter-num">{moves.length}</span> / 9
        </div>
        <div className="game-controls">
          <button type="button" className="reset-btn" onClick={handleReset}>New game</button>
          <button type="button" className="mode-change-btn" onClick={handleChangeMode}>Change mode</button>
        </div>
      </div>

      {/* Stats column only for signed-in users */}
      {!isGuest && (
        <div className="stats-col">
          <Leaderboard entries={leaderboard} error={apiError} />
          <GameHistory games={history} error={apiError} />
        </div>
      )}
    </div>
  )
}