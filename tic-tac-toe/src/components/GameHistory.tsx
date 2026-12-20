import type { GameResult } from '../api/gameApi'

interface Props {
  games: GameResult[]
  error: string | null
}

/* Hoisted outside component — no allocation on every render */
function badgeClass(outcome: GameResult['outcome']): string {
  if (outcome === 'X') return 'badge badge-x'
  if (outcome === 'O') return 'badge badge-o'
  return 'badge badge-draw'
}

function badgeLabel(outcome: GameResult['outcome']): string {
  if (outcome === 'X') return 'X wins'
  if (outcome === 'O') return 'O wins'
  return 'Draw'
}

function formatTime(ts: string): string {
  const d = new Date(ts)
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const date = d.toLocaleDateString([], { month: 'short', day: 'numeric' })
  return `${time}, ${date}`
}

export default function GameHistory({ games, error }: Props) {
  return (
    <div className="panel">
      <p className="panel-label">Recent games</p>
      {error ? (
        <p className="panel-error">Could not load history</p>
      ) : games.length === 0 ? (
        <p className="panel-empty">No games yet — play one</p>
      ) : (
        <ul className="history-list" aria-label="Game history">
          {games.slice(0, 10).map((game) => (
            <li key={game.id} className="history-row">
              <span className={badgeClass(game.outcome)}>{badgeLabel(game.outcome)}</span>
              <span className="history-time">{formatTime(game.timestamp)}</span>
              <span className="history-moves">{game.moves.length} mv</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
