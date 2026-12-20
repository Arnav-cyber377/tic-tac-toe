# Design Document

## Overview

This feature introduces a Node.js/Express API server (`server/`) as a sibling to the existing Vite frontend (`src/`), both living inside the `tic-tac-toe/` project root. The API stores game results in memory, computes leaderboard aggregates on demand, and serves game history. The React frontend is extended with a custom hook and two new display components that call the API and render beneath the existing board.

No existing game logic, styling tokens, or component interfaces are changed — the feature is purely additive.

**Key decisions:**

- **In-memory store only.** A plain JS array + object in the server process satisfies the requirement. No database, ORM, or file I/O is needed.
- **Single Express app, no router files.** Three endpoints are simple enough to live in `server/index.js` without splitting into router modules. If the endpoint count grows, routes can be extracted later.
- **Plain CommonJS server.** The frontend already uses ESM (`"type": "module"`). Using CommonJS for the server avoids any `--experimental-vm-modules` flag or `ts-node/esm` loader, while keeping the server runnable with `node server/index.js`.
- **TypeScript on the frontend only.** The server is plain JS with JSDoc annotations — the value of full TS on a three-route in-memory server does not justify the extra tsconfig and build step.
- **Leaderboard computed from the store at request time.** A derived aggregate is simpler to reason about than a separately maintained counter object that can drift.
- **`useGameApi` custom hook.** Centralises all fetch logic and error state so `App.tsx` stays focused on game mechanics.
- **Move tracking in the frontend.** The existing `App.tsx` does not record moves; a `moves` state array will be added alongside the existing `board` state.

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        A[App.tsx\ngame logic + board]
        B[useGameApi hook\nfetch / state]
        C[Leaderboard.tsx]
        D[GameHistory.tsx]
        A -- calls --> B
        B -- data --> C
        B -- data --> D
    end

    subgraph Node Process :3001
        E[Express server/index.js]
        F[In-Memory Store\ngames array]
        E -- read/write --> F
    end

    B -- POST /api/games --> E
    B -- GET /api/leaderboard --> E
    B -- GET /api/games --> E
```

The browser and Node process run as two separate processes during development. Vite proxies nothing — the hook calls `http://localhost:3001` directly, and CORS headers on the server allow it.

---

## Directory Layout

```
tic-tac-toe/
├── server/
│   ├── index.js          ← Express app (CJS)
│   └── package.json      ← { "main": "index.js", dependencies: express cors }
├── src/
│   ├── api/
│   │   └── gameApi.ts    ← typed fetch wrappers (POST game, GET leaderboard, GET games)
│   ├── hooks/
│   │   └── useGameApi.ts ← custom hook: state + actions
│   ├── components/
│   │   ├── Leaderboard.tsx
│   │   └── GameHistory.tsx
│   ├── App.tsx           ← extended with move tracking + useGameApi
│   ├── App.css           ← extended with panel styles
│   └── ...existing files unchanged
└── package.json          ← unchanged (frontend only)
```

---

## Data Models

### Server-side (JS, in-memory)

```js
// Stored in the games array
{
  id: 1,                        // auto-increment integer
  outcome: "X" | "O" | "draw",
  players: ["X", "O"],
  moves: [
    { player: "X", cellIndex: 4, moveNumber: 1 },
    { player: "O", cellIndex: 0, moveNumber: 2 },
    // …
  ],
  timestamp: "2026-12-19T22:53:00.000Z"  // ISO 8601, set by server
}
```

```js
// Leaderboard computed at GET /api/leaderboard
[
  { player: "X", wins: 3, losses: 1, draws: 2 },
  { player: "O", wins: 1, losses: 3, draws: 2 }
]
```

### Frontend TypeScript types (`src/api/gameApi.ts`)

```ts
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
```

---

## Components and Interfaces

### `src/api/gameApi.ts` — Fetch wrappers

Three plain async functions; no state. All throw on network errors (the hook handles them).

```ts
const BASE = 'http://localhost:3001'

postGame(outcome: Outcome, moves: Move[]): Promise<GameResult>
getLeaderboard(): Promise<LeaderboardEntry[]>
getGames(): Promise<GameResult[]>
```

### `src/hooks/useGameApi.ts` — Custom hook

Owns all async state so `App.tsx` calls a single hook.

```ts
interface UseGameApiReturn {
  leaderboard: LeaderboardEntry[]
  history: GameResult[]
  apiError: string | null
  saveGame: (outcome: Outcome, moves: Move[]) => Promise<void>
  // saveGame calls postGame, then refreshes leaderboard + history on success
}

function useGameApi(): UseGameApiReturn
```

State fields:
- `leaderboard` — initialised from `GET /api/leaderboard` on mount
- `history` — initialised from `GET /api/games` on mount
- `apiError` — string set when any call fails; cleared on the next successful call

### `src/App.tsx` — Extensions

New state added alongside existing state:
```ts
const [moves, setMoves] = useState<Move[]>([])
```

`handleClick` appends a Move entry each time a cell is placed:
```ts
setMoves(prev => [...prev, { player: isXTurn ? 'X' : 'O', cellIndex: index, moveNumber: prev.length + 1 }])
```

`handleReset` clears `moves` as well as `board`.

A `useEffect` watches `winner` and `isDraw`; when either becomes true and the game has not yet been submitted, it calls `saveGame` and schedules a data refresh. A `submitted` ref prevents double-submission when React StrictMode double-invokes effects.

```ts
const submitted = useRef(false)
useEffect(() => {
  if ((winner || isDraw) && !submitted.current) {
    submitted.current = true
    saveGame(winner ?? 'draw', moves)
  }
}, [winner, isDraw])
// reset submitted.current in handleReset
```

The hook's `apiError` is rendered as a dismissible notice above the board when non-null.

### `src/components/Leaderboard.tsx`

Props: `entries: LeaderboardEntry[]`, `error: string | null`

Renders a two-row table (one row per player). Columns: Player · Wins · Losses · Draws.
Player X cells use the neon-pink colour token (`#ff4fa3`); player O cells use neon-cyan (`#00e5ff`).

### `src/components/GameHistory.tsx`

Props: `games: GameResult[]`, `error: string | null`

Renders a list of the first 10 items from `games` (the hook already receives newest-first from the API). Each row:
- Outcome badge (colour-coded: pink = X wins, cyan = O wins, gold = draw)
- Human-readable timestamp via `new Date(timestamp).toLocaleString()`
- Move count: `{moves.length} moves`

---

## API Endpoints

### `POST /api/games`

**Request body:**
```json
{
  "outcome": "X",
  "players": ["X", "O"],
  "moves": [{ "player": "X", "cellIndex": 4, "moveNumber": 1 }]
}
```

**Validation** (400 on failure):
- `outcome` present and one of `"X"`, `"O"`, `"draw"`
- `moves` present and an array

**Success — 201:**
```json
{ "id": 1, "outcome": "X", "players": ["X","O"], "moves": [...], "timestamp": "..." }
```

### `GET /api/games`

Returns all stored games, reversed (newest first). **200** always.

```json
[{ "id": 2, ... }, { "id": 1, ... }]
```

### `GET /api/leaderboard`

Iterates the games array and aggregates counts. Returns entries for `"X"` and `"O"` even when the store is empty (counts default to 0). **200** always.

```json
[
  { "player": "X", "wins": 0, "losses": 0, "draws": 0 },
  { "player": "O", "wins": 0, "losses": 0, "draws": 0 }
]
```

### `404` catch-all

```json
{ "error": "Not found" }
```

---

## Error Handling

| Failure scenario | Server behaviour | Frontend behaviour |
|---|---|---|
| Missing / invalid `outcome` in POST body | 400 + `{ "error": "..." }` | `apiError` set, toast shown, gameplay unblocked |
| Missing `moves` in POST body | 400 + `{ "error": "..." }` | Same as above |
| Network unreachable (server not running) | — | `apiError` set, toast shown; panels show "Could not load" |
| GET endpoints — no stored data | 200 + empty array / zero-counts | Panels render empty/zero state gracefully |
| React StrictMode double-effect | — | `submitted` ref prevents duplicate POST |

Errors are non-fatal. The game board and reset button remain fully interactive at all times regardless of API state.

---

## CORS Configuration

The server uses the `cors` npm package configured to allow only `http://localhost:5173`:

```js
const cors = require('cors')
app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json())
```

---

## Testing Strategy

This feature does not involve complex invariants, parsers, serialisers, or algebraic properties, so property-based testing is not the right fit. The appropriate strategies are:

- **Unit tests (Jest / Vitest)** for the leaderboard aggregate logic: given an array of game results, verify the computed wins/losses/draws for each player match expected counts. These are example-based because the input/output space is small and exhaustively enumerable.
- **Integration tests** for each Express endpoint using a lightweight HTTP client (e.g. `supertest`): send crafted requests and assert status codes, response shapes, and validation error messages. Covers Requirements 1–4 completely.
- **Component tests** (React Testing Library) for `Leaderboard.tsx` and `GameHistory.tsx`: render with mock props, assert displayed text. Simple snapshot / example tests suffice.
- **Manual smoke test** for the full flow: start both processes, play a game, verify the panels update and data persists across resets within the session.

_Validates: Requirements 1, 2, 3, 4, 5, 6, 7_
