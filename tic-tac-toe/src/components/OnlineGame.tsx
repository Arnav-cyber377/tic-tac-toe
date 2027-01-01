import { memo, useState, useEffect } from 'react'
import { useOnlineGame } from '../hooks/useOnlineGame'
import type { OnlineGameRow } from '../hooks/useOnlineGame'
import { checkWinner } from '../ai/minimax'
import type { Cell } from '../ai/minimax'
import Matchmaking from './Matchmaking'
import Leaderboard from './Leaderboard'
import GameHistory from './GameHistory'
import type { LeaderboardEntry, GameResult } from '../api/gameApi'

interface Props {
  userId:        string
  onChangeMode:  () => void
  onGameSaved:   () => void
  leaderboard:   LeaderboardEntry[]
  history:       GameResult[]
  apiError:      string | null
}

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

function boardFromRow(row: OnlineGameRow): Cell[] {
  return row.board.map(c => (c === 'X' || c === 'O' ? c : null))
}

export default function OnlineGame({
  userId, onChangeMode, onGameSaved, leaderboard, history, apiError,
}: Props) {
  const {
    matchStatus, game, myRole, error,
    joinQueue, leaveQueue, makeMove, abandonGame, reset,
  } = useOnlineGame(userId, onGameSaved)

  // Mark-key table for SVG animation — bump when a cell gets newly filled
  const [markKeys, setMarkKeys]   = useState<number[]>(Array(9).fill(0))
  const [prevBoard, setPrevBoard] = useState<(string | null)[]>(Array(9).fill(null))

  useEffect(() => {
    if (!game) return
    game.board.forEach((cell, i) => {
      if (cell && !prevBoard[i]) {
        setMarkKeys(k => { const n = [...k]; n[i] = n[i] + 1; return n })
      }
    })
    setPrevBoard([...game.board])
  }, [game?.board]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-join when this component mounts
  useEffect(() => {
    joinQueue()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Cancel: leave queue + return to mode selector
  function handleCancel() {
    leaveQueue()
    onChangeMode()
  }

  // Retry: re-enter the queue without leaving the online-game screen
  function handleRetry() {
    joinQueue()
  }

  // After a finished/timed-out game, start a new search
  function handleNewOnlineGame() {
    reset()
    joinQueue()
  }

  // Show matchmaking screen while searching or timed-out
  if (matchStatus === 'idle' || matchStatus === 'queuing' || matchStatus === 'timed_out') {
    return (
      <Matchmaking
        matchStatus={matchStatus}
        onCancel={handleCancel}
        onRetry={handleRetry}
      />
    )
  }

  if (!game) {
    return (
      <Matchmaking
        matchStatus={matchStatus}
        onCancel={handleCancel}
        onRetry={handleRetry}
      />
    )
  }

  const board   = boardFromRow(game)
  const result  = checkWinner(board)
  const winner  = result?.winner ?? null
  const winLine = result?.line ?? []
  const isDraw  = !winner && board.every(c => c !== null)
  const isOver  = !!winner || isDraw || game.status === 'abandoned'
  const isMyTurn = !isOver && game.current_turn === myRole
  const rimClass = isOver ? 'rim-done' : game.current_turn === 'X' ? 'rim-x' : 'rim-o'

  let pillText  = ''
  let pillClass = ''
  if (game.status === 'abandoned') {
    pillText  = 'Opponent left'
    pillClass = 'turn-pill turn-draw turn-win'
  } else if (winner) {
    pillText  = winner === myRole ? 'You win!' : 'You lose'
    pillClass = 'turn-pill turn-' + winner.toLowerCase() + ' turn-win'
  } else if (isDraw) {
    pillText  = 'Draw'
    pillClass = 'turn-pill turn-draw turn-win'
  } else if (isMyTurn) {
    pillText  = 'Your turn'
    pillClass = 'turn-pill turn-' + (myRole ?? 'x').toLowerCase()
  } else {
    pillText  = "Opponent's turn"
    pillClass = 'turn-pill turn-' + game.current_turn.toLowerCase()
  }

  return (
    <div className="app">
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

      <div className="account-bar">
        <span className="online-role-badge">
          You are <strong className={myRole === 'X' ? 'title-x' : 'title-o'}>{myRole}</strong>
        </span>
        <button
          type="button"
          className="mode-change-btn"
          onClick={() => { abandonGame(); onChangeMode() }}
          aria-label="Leave game and return to mode selection"
        >
          Leave
        </button>
      </div>

      {error && (
        <div className="error-area">
          <div className="api-error" role="alert">{error}</div>
        </div>
      )}

      <div className="game-col">
        <div className={'board-wrap ' + rimClass}>
          <div className="board" role="group" aria-label="Game board">
            {board.map((cell, i) => {
              const isWin    = winLine.includes(i)
              const disabled = !!cell || isOver || !isMyTurn
              const isEmpty  = !cell && !isOver && isMyTurn
              return (
                <button
                  key={i}
                  type="button"
                  className={['cell', isWin ? 'cell-win' : '', isEmpty ? 'cell-hoverable' : ''].join(' ').trim()}
                  style={isEmpty ? { color: myRole === 'X' ? 'var(--x)' : 'var(--o)' } : undefined}
                  onClick={() => makeMove(i)}
                  disabled={disabled}
                  aria-label={
                    cell
                      ? cell + ', cell ' + (i + 1) + (isWin ? ', winning' : '')
                      : 'Cell ' + (i + 1) + ', empty'
                  }
                >
                  {cell === 'X' && <MarkX key={markKeys[i]} />}
                  {cell === 'O' && <MarkO key={markKeys[i]} />}
                </button>
              )
            })}
          </div>
        </div>

        <div className="move-counter" aria-live="polite">
          Move <span className="move-counter-num">{board.filter(Boolean).length}</span> / 9
        </div>

        <div className="game-controls">
          {isOver && (
            <button type="button" className="reset-btn" onClick={handleNewOnlineGame}>
              New match
            </button>
          )}
          <button type="button" className="mode-change-btn" onClick={onChangeMode}>
            Change mode
          </button>
        </div>
      </div>

      <div className="stats-col">
        <Leaderboard entries={leaderboard} error={apiError} />
        <GameHistory games={history} error={apiError} />
      </div>
    </div>
  )
}
