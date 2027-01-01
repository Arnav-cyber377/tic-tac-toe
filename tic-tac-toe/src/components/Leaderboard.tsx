import type { LeaderboardEntry } from '../api/gameApi'

interface Props {
  entries: LeaderboardEntry[]
  error: string | null
}

/* Total games played — used to compute win-bar width */
function totalGames(entries: LeaderboardEntry[]): number {
  if (!entries.length) return 0
  // Every game contributes 1 to one player's wins (or 1 draw each)
  // Use first entry's wins+losses+draws as the total
  const e = entries[0]
  return e.wins + e.losses + e.draws
}

export default function Leaderboard({ entries, error }: Props) {
  const total = totalGames(entries)

  return (
    <div className="panel">
      <p className="panel-label" id="lb-title">Record</p>
      {error ? (
        <p className="panel-error">Could not load leaderboard</p>
      ) : (
        <table className="lb-table" aria-labelledby="lb-title">
          <thead>
            <tr>
              <th scope="col" style={{ textAlign: 'left' }}>Player</th>
              <th scope="col" aria-label="Wins">W</th>
              <th scope="col" aria-label="Losses">L</th>
              <th scope="col" aria-label="Draws">D</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => {
              const isX = e.player === 'X'
              const winPct = total > 0 ? (e.wins / total) * 100 : 0
              return (
                <tr key={e.player} className="lb-row">
                  <td>
                    <div className="lb-player">
                      <span className={`lb-swatch ${isX ? 'lb-swatch-x' : 'lb-swatch-o'}`}>
                        {e.player}
                      </span>
                      <div className="lb-win-bar">
                        <span className="lb-name">{isX ? 'Player X' : 'Player O'}</span>
                        <div className="lb-bar-track">
                          <div
                            className={`lb-bar-fill ${isX ? 'lb-bar-fill-x' : 'lb-bar-fill-o'}`}
                            style={{ width: `${winPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="lb-num">{e.wins}</td>
                  <td className="lb-num-muted">{e.losses}</td>
                  <td className="lb-num-muted">{e.draws}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
