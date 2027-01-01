/**
 * Minimax with alpha-beta pruning for Tic-Tac-Toe.
 *
 * Convention:
 *   X = human (minimiser - wants the lowest score)
 *   O = AI    (maximiser - wants the highest score)
 *
 * Scores:   O wins -> +10 - depth   (prefers faster wins)
 *           X wins -> -10 + depth   (prefers slower losses)
 *           draw   -> 0
 */

export type Cell = 'X' | 'O' | null

export const WINNING_LINES: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

/** Returns the winner on the given board, or null. */
export function checkWinner(board: Cell[]): { winner: Cell; line: number[] } | null {
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a, b, c] }
    }
  }
  return null
}

function terminal(board: Cell[]): boolean {
  return !!checkWinner(board) || board.every(c => c !== null)
}

function score(board: Cell[], depth: number): number {
  const result = checkWinner(board)
  if (result?.winner === 'O') return 10 - depth
  if (result?.winner === 'X') return depth - 10
  return 0
}

function minimax(
  board: Cell[],
  depth: number,
  isMaximising: boolean,
  alpha: number,
  beta: number,
): number {
  if (terminal(board)) return score(board, depth)

  if (isMaximising) {
    let best = -Infinity
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue
      board[i] = 'O'
      best = Math.max(best, minimax(board, depth + 1, false, alpha, beta))
      board[i] = null
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (let i = 0; i < 9; i++) {
      if (board[i] !== null) continue
      board[i] = 'X'
      best = Math.min(best, minimax(board, depth + 1, true, alpha, beta))
      board[i] = null
      beta = Math.min(beta, best)
      if (beta <= alpha) break
    }
    return best
  }
}

/**
 * Returns the index of the best move for O (the AI).
 * Assumes it is O's turn. Throws if no empty cell exists.
 */
export function getBestMove(board: Cell[]): number {
  let bestScore = -Infinity
  let bestMove = -1
  const b = board.slice() as Cell[]
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue
    b[i] = 'O'
    const s = minimax(b, 0, false, -Infinity, Infinity)
    b[i] = null
    if (s > bestScore) {
      bestScore = s
      bestMove = i
    }
  }
  if (bestMove === -1) throw new Error('getBestMove called on a full board')
  return bestMove
}
