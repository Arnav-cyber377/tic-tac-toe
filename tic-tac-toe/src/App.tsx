import { useState, useRef, useEffect, memo } from 'react'
import './App.css'
import type { Move } from './api/gameApi'
import { useGameApi } from './hooks/useGameApi'
import Leaderboard from './components/Leaderboard'
import GameHistory from './components/GameHistory'

/* ── Types ───────────────────────────────────────────────── */
type Cell = 'X' | 'O' | null

/* ── Game logic — hoisted outside component ─────────────── */
const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function checkWinner(board: Cell[]): { winner: Cell; line: number[] } | null {
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] }
    }
  }
  return null
}

/* ── SVG marks — memoised, extracted outside App ────────── */
/* Each mark draws itself via stroke-dashoffset animation.    */
/* A new key forces React to remount (re-trigger animation).  */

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

/* ── App ─────────────────────────────────────────────────── */
export default function App() {
  const [board, setBoard] = useState<Cell[]>(Array(9).fill(null))
  const [isXTurn, setIsXTurn] = useState(true)
  const [moves, setMoves] = useState<Move[]>([])
  const [showError, setShowError] = useState(true)
  // Tracks how many times a cell has been placed — used as SVG animation key
  const [markKeys, setMarkKeys] = useState<number[]>(Array(9).fill(0))

  const { leaderboard, history, apiError, saveGame } = useGameApi()
  const submitted = useRef(false)

  const result = checkWinner(board)
  const winner = result?.winner ?? null
  const winLine = result?.line ?? []
  const isDraw = !winner && board.every((cell) => cell !== null)
  const isOver = !!winner || isDraw

  useEffect(() => {
    if (apiError) setShowError(true)
  }, [apiError])

  useEffect(() => {
    if ((winner || isDraw) && !submitted.current) {
      submitted.current = true
      saveGame(winner ?? 'draw', moves)
    }
  }, [winner, isDraw]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleClick(index: number) {
    if (board[index] || isOver) return
    const player: Cell = isXTurn ? 'X' : 'O'
    setMoves(prev => [...prev, { player, cellIndex: index, moveNumber: prev.length + 1 }])
    setMarkKeys(prev => { const k = [...prev]; k[index] = k[index] + 1; return k })
    const next = board.slice()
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
  }

  /* Turn pill content */
  let pillText = ''
  let pillClass = ''
  if (winner) {
    pillText = `${winner} wins`
    pillClass = `turn-pill turn-${winner.toLowerCase()} turn-win`
  } else if (isDraw) {
    pillText = 'Draw'
    pillClass = 'turn-pill turn-draw turn-win'
  } else {
    pillText = `${isXTurn ? 'X' : 'O'} to move`
    pillClass = `turn-pill turn-${isXTurn ? 'x' : 'o'}`
  }

  /* Board rim class */
  const rimClass = isOver ? 'rim-done' : isXTurn ? 'rim-x' : 'rim-o'

  return (
    <div className="app">

      {/* ── Header ── */}
      <header className="app-header">
        <h1 className="title">
          <span className="title-player title-x">X</span>
          <span className="title-sep">vs</span>
          <span className="title-player title-o">O</span>
        </h1>

        <div className={pillClass} role="status" aria-live="polite">
          {!isOver && <span className="turn-pill-dot" aria-hidden="true" />}
          {pillText}
        </div>
      </header>

      {/* ── API error ── */}
      {apiError && showError && (
        <div className="error-area">
          <div className="api-error" role="alert">
            {apiError}
            <button
              className="api-error-close"
              onClick={() => setShowError(false)}
              aria-label="Dismiss error"
            >×</button>
          </div>
        </div>
      )}

      {/* ── Game column ── */}
      <div className="game-col">
        <div className={`board-wrap ${rimClass}`}>
          <div className="board">
            {board.map((cell, i) => {
              const isWin = winLine.includes(i)
              const isEmpty = !cell && !isOver
              return (
                <button
                  key={i}
                  className={[
                    'cell',
                    isWin ? 'cell-win' : '',
                    isEmpty ? 'cell-hoverable' : '',
                  ].join(' ').trim()}
                  style={isEmpty ? { color: isXTurn ? 'var(--x)' : 'var(--o)' } : undefined}
                  onClick={() => handleClick(i)}
                  disabled={!!cell || isOver}
                  aria-label={
                    cell
                      ? `${cell}, cell ${i + 1}${isWin ? ', winning' : ''}`
                      : `Cell ${i + 1}, empty`
                  }
                >
                  {cell === 'X' && <MarkX key={markKeys[i]} />}
                  {cell === 'O' && <MarkO key={markKeys[i]} />}
                </button>
              )
            })}
          </div>
        </div>

        <button className="reset-btn" onClick={handleReset}>
          New game
        </button>
      </div>

      {/* ── Stats column ── */}
      <div className="stats-col">
        <Leaderboard entries={leaderboard} error={apiError} />
        <GameHistory games={history} error={apiError} />
      </div>

    </div>
  )
}
