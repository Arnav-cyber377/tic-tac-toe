import { useState, useEffect } from 'react'
import type { MatchStatus } from '../hooks/useOnlineGame'

interface Props {
  matchStatus: MatchStatus
  onCancel:   () => void
  onRetry:    () => void
}

export default function Matchmaking({ matchStatus, onCancel, onRetry }: Props) {
  const [elapsed, setElapsed] = useState(0)

  // Count up while searching
  useEffect(() => {
    if (matchStatus !== 'queuing') { setElapsed(0); return }
    const id = setInterval(() => setElapsed(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [matchStatus])

  const isTimedOut = matchStatus === 'timed_out'

  return (
    <main className="mode-wrap" aria-live="polite" aria-label="Matchmaking screen">
      <div className="mode-card matchmaking-card">
        <h1 className="auth-title">X vs O</h1>
        <p className="auth-subtitle">Online Match</p>

        {isTimedOut ? (
          <>
            <div className="matchmaking-timeout-icon" aria-hidden="true">&#x231B;</div>
            <p className="matchmaking-status matchmaking-timeout-text">No opponent found</p>
            <p className="matchmaking-hint">Nobody joined within 60 seconds</p>
            <div className="game-controls matchmaking-actions">
              <button
                type="button"
                className="reset-btn"
                onClick={onRetry}
                aria-label="Search for an opponent again"
              >
                Retry
              </button>
              <button
                type="button"
                className="mode-change-btn"
                onClick={onCancel}
                aria-label="Return to game mode selection"
              >
                Game Menu
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="matchmaking-spinner" aria-hidden="true">
              <span className="spinner-ring" />
            </div>
            <p className="matchmaking-status">Searching for an opponent&hellip;</p>
            <p className="matchmaking-hint">
              {elapsed > 0 ? `${elapsed}s — still looking` : 'This may take a few seconds'}
            </p>
            <button
              type="button"
              className="mode-change-btn matchmaking-cancel"
              onClick={onCancel}
              aria-label="Cancel matchmaking and return to mode selection"
            >
              Cancel Search
            </button>
          </>
        )}
      </div>
    </main>
  )
}
