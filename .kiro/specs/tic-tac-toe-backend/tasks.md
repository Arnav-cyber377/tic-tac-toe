# Implementation Plan: Tic-Tac-Toe Backend

## Overview

Ten task groups covering the Express server scaffold, all three API endpoints, the frontend fetch layer, the custom hook, App.tsx extensions, the two new display components, neon-glow panel styles, and an integration checkpoint with optional tests. Tasks in each wave can be worked in parallel; later waves depend on earlier ones completing first.

## Tasks

- [x] 1. Set up the Express server scaffold
  - [x] 1.1. Create `server/package.json` with `express` and `cors` as dependencies and `"main": "index.js"`
    _Requirements: 4.2_
  - [x] 1.2. Install server dependencies by running `npm install` inside `server/`
    _Requirements: 4.1, 4.2_
  - [x] 1.3. Create `server/index.js` with Express app, `cors` middleware restricted to `http://localhost:5173`, `express.json()` middleware, and server listening on port 3001
    _Requirements: 4.1, 4.2_
  - [x] 1.4. Add a 404 catch-all route that returns `{ "error": "Not found" }` with HTTP 404
    _Requirements: 4.3_

- [x] 2. Implement the in-memory store and `POST /api/games` endpoint
  - [x] 2.1. Declare the `games` array and an auto-increment `nextId` counter at module scope in `server/index.js`
    _Requirements: 1.1_
  - [x] 2.2. Implement request validation in `POST /api/games`: return HTTP 400 + JSON error when `outcome` is missing, when `moves` is missing, or when `outcome` is not one of `"X"`, `"O"`, `"draw"`
    _Requirements: 1.2, 1.3, 1.4_
  - [x] 2.3. On valid request, build the Game Result object (assign `id`, set `timestamp` to `new Date().toISOString()`, copy `outcome`, set `players: ["X","O"]`, copy `moves`), push to `games`, and respond HTTP 201 with the stored record
    _Requirements: 1.1, 1.5_

- [x] 3. Implement `GET /api/games` and `GET /api/leaderboard` endpoints
  - [x] 3.1. Implement `GET /api/games`: return `[...games].reverse()` as a JSON array with HTTP 200
    _Requirements: 2.1, 2.2, 2.3_
  - [x] 3.2. Implement `GET /api/leaderboard`: iterate `games`, aggregate wins/losses/draws per player, and return a two-entry array for `"X"` and `"O"` with HTTP 200; default all counts to zero when no games are stored
    _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 4. Add TypeScript types and fetch wrappers on the frontend
  - [x] 4.1. Create `src/api/gameApi.ts` with exported types `Outcome`, `Move`, `GameResult`, and `LeaderboardEntry`
    _Requirements: 5.1_
  - [x] 4.2. Add `postGame(outcome, moves)` async function to `src/api/gameApi.ts` that POSTs to `http://localhost:3001/api/games` and returns the parsed `GameResult`; throws on non-2xx responses
    _Requirements: 5.1, 5.2_
  - [x] 4.3. Add `getLeaderboard()` async function to `src/api/gameApi.ts` that GETs `/api/leaderboard` and returns `LeaderboardEntry[]`
    _Requirements: 6.1, 6.2_
  - [x] 4.4. Add `getGames()` async function to `src/api/gameApi.ts` that GETs `/api/games` and returns `GameResult[]`
    _Requirements: 7.1, 7.2_

- [x] 5. Implement the `useGameApi` custom hook
  - [x] 5.1. Create `src/hooks/useGameApi.ts`; initialise `leaderboard`, `history`, and `apiError` state; on mount fetch both `getLeaderboard()` and `getGames()` in parallel and populate state, setting `apiError` on failure
    _Requirements: 6.1, 6.4, 7.1, 7.5_
  - [x] 5.2. Implement `saveGame(outcome, moves)` inside the hook: call `postGame`, then on success call `getLeaderboard()` and `getGames()` to refresh state; on any error set `apiError` without throwing
    _Requirements: 5.1, 5.2, 5.3, 6.2, 7.2_
  - [x] 5.3. Return `{ leaderboard, history, apiError, saveGame }` from the hook
    _Requirements: 5.3_

- [x] 6. Extend `App.tsx` with move tracking and API integration
  - [x] 6.1. Add `moves` state (`useState<Move[]>([])`) to `App.tsx`; in `handleClick` append `{ player, cellIndex: index, moveNumber: moves.length + 1 }` before updating `board`; in `handleReset` reset `moves` to `[]`
    _Requirements: 5.1_
  - [x] 6.2. Add a `submitted` ref (`useRef(false)`) and a `useEffect` that fires when `winner` or `isDraw` becomes truthy: if `!submitted.current`, set it to `true` and call `saveGame(winner ?? 'draw', moves)`; reset `submitted.current = false` inside `handleReset`
    _Requirements: 5.1, 5.2, 5.3_
  - [x] 6.3. Render the `apiError` string as a non-blocking dismissible notice above the board when `apiError` is non-null; include a close button that clears the error display
    _Requirements: 5.2_
  - [x] 6.4. Render `<Leaderboard entries={leaderboard} error={apiError} />` and `<GameHistory games={history} error={apiError} />` below the reset button in `App.tsx`
    _Requirements: 6.1, 7.1_

- [x] 7. Build the `Leaderboard` component
  - [x] 7.1. Create `src/components/Leaderboard.tsx`; accept props `entries: LeaderboardEntry[]` and `error: string | null`; render a panel with heading "Leaderboard"
    _Requirements: 6.1, 6.3_
  - [x] 7.2. Render a table with columns Player · Wins · Losses · Draws; colour the Player cell neon-pink (`#ff4fa3`) for X and neon-cyan (`#00e5ff`) for O
    _Requirements: 6.1, 6.3_
  - [x] 7.3. When `error` is non-null, render "Could not load leaderboard" in place of the table
    _Requirements: 6.4_

- [x] 8. Build the `GameHistory` component
  - [x] 8.1. Create `src/components/GameHistory.tsx`; accept props `games: GameResult[]` and `error: string | null`; render a panel with heading "Recent Games"
    _Requirements: 7.1, 7.4_
  - [x] 8.2. Render up to 10 rows from `games` (already newest-first); each row shows a colour-coded outcome badge (pink = X wins, cyan = O wins, gold = draw), `new Date(timestamp).toLocaleString()`, and `{moves.length} moves`
    _Requirements: 7.1, 7.3, 7.4_
  - [x] 8.3. When `games` is empty and `error` is null, render a "No games played yet" placeholder
    _Requirements: 7.1_
  - [x] 8.4. When `error` is non-null, render "Could not load history" in place of the list
    _Requirements: 7.5_

- [x] 9. Add neon-glow panel styles
  - [x] 9.1. Append panel styles to `src/App.css`: `.panel` base class (dark background, neon-purple border with glow, border-radius, padding); `.panel-title` heading style consistent with `.title`; `.panel-table` and `.history-list` styles with neon-tinted borders; `.badge` classes for X (pink), O (cyan), and draw (gold) outcome indicators
    _Requirements: 6.3, 7.4_

- [x] 10. Integration checkpoint — verify full flow end to end
  - [x] 10.1. Add a `"dev": "node index.js"` script to `server/package.json` so the server can be started with `npm run dev` from the `server/` directory
    _Requirements: 4.2_
  - [ ]* 10.2. Write integration tests for `POST /api/games` using supertest: valid body returns 201 + correct shape; missing `outcome` returns 400; invalid `outcome` value returns 400; missing `moves` returns 400
    _Requirements: 1.2, 1.3, 1.4, 1.5_
  - [ ]* 10.3. Write integration tests for `GET /api/games`: empty store returns `[]`; after one POST returns array of length 1 with correct fields; two POSTs return newest-first order
    _Requirements: 2.1, 2.2, 2.3_
  - [ ]* 10.4. Write integration tests for `GET /api/leaderboard`: empty store returns zero-counts for both players; after X-win POST increments X wins and O losses; after draw POST increments draws for both
    _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [ ]* 10.5. Write integration test for the 404 catch-all: request to `/api/unknown` returns HTTP 404 with `{ "error": "Not found" }`
    _Requirements: 4.3_

## Notes

- Tasks 10.2–10.5 are optional (`*`). The integration tests require adding `jest` and `supertest` to `server/` devDependencies.
- Both processes must be running simultaneously during development: `node server/index.js` on port 3001 and `vite` on port 5173.
- The `submitted` ref in task 6.2 is essential to prevent React StrictMode from sending duplicate POSTs during development.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4", "2.1", "4.1"] },
    { "id": 4, "tasks": ["2.2", "2.3"] },
    { "id": 5, "tasks": ["3.1", "3.2", "4.2", "4.3", "4.4"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3"] },
    { "id": 7, "tasks": ["6.1", "6.2", "6.3", "6.4", "7.1", "7.2", "7.3", "8.1", "8.2", "8.3", "8.4", "9.1"] },
    { "id": 8, "tasks": ["10.1", "10.2", "10.3", "10.4", "10.5"] }
  ]
}
```
