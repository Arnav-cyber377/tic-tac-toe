# Requirements Document

## Introduction

This feature adds a Node.js/Express backend to the existing Tic-Tac-Toe game and extends the React frontend to consume it. The backend stores game results in memory, exposes a leaderboard with per-player win/loss/draw aggregates, and exposes a game history list. The React frontend gains a leaderboard panel and a game history panel, both displayed below the game board, styled consistently with the existing neon-glow aesthetic.

The existing frontend game logic (win detection, draw detection, turn alternation, reset) is preserved and unchanged. The backend is introduced as a sibling `server/` directory inside the existing `tic-tac-toe` project.

## Glossary

| Term | Definition |
|------|------------|
| **Game Result** | A single completed game record containing the outcome, the two player symbols, the sequence of moves, and an ISO 8601 timestamp. |
| **Outcome** | One of three terminal states: `"X"` (player X wins), `"O"` (player O wins), or `"draw"`. |
| **Move** | A single cell placement represented as `{ player: "X" \| "O", cellIndex: 0–8, moveNumber: 1–9 }`. |
| **Player** | One of the two symbols used in the game: `"X"` or `"O"`. |
| **Leaderboard Entry** | An aggregate record for one Player containing total wins, losses, and draws. |
| **In-Memory Store** | A JavaScript array held in the Express server process; data is not persisted to disk and resets on server restart. |
| **API** | The Express HTTP server that exposes REST endpoints to the frontend. |
| **Frontend** | The existing Vite + React + TypeScript application in `tic-tac-toe/src/`. |
| **Game History** | The ordered list of all Game Results recorded since the server started, newest first. |
| **CORS** | Cross-Origin Resource Sharing HTTP headers that allow the frontend dev server (port 5173) to call the API (port 3001). |

## Requirements

### Requirement 1: Save Game Result

**User Story:** As a player, I want each completed game to be automatically saved so that my results are recorded without any manual action.

#### Acceptance Criteria

1.1 WHEN a game reaches a terminal state (win or draw) and the frontend calls `POST /api/games`, THE API SHALL store a Game Result containing the outcome, both player symbols, the ordered list of moves, and an ISO 8601 timestamp.

1.2 WHEN `POST /api/games` receives a request body missing the `outcome` field, THEN THE API SHALL respond with HTTP 400 and a JSON error message.

1.3 WHEN `POST /api/games` receives a request body missing the `moves` array, THEN THE API SHALL respond with HTTP 400 and a JSON error message.

1.4 WHEN `POST /api/games` receives a request body where `outcome` is not one of `"X"`, `"O"`, or `"draw"`, THEN THE API SHALL respond with HTTP 400 and a JSON error message.

1.5 WHEN `POST /api/games` successfully stores a Game Result, THE API SHALL respond with HTTP 201 and the stored Game Result including a server-assigned numeric `id`.

### Requirement 2: Game History Endpoint

**User Story:** As a player, I want to view a list of past games so that I can review how previous matches ended.

#### Acceptance Criteria

2.1 WHEN a client calls `GET /api/games`, THE API SHALL respond with HTTP 200 and a JSON array of all stored Game Results ordered newest first.

2.2 WHILE no games have been saved, THE API SHALL respond to `GET /api/games` with HTTP 200 and an empty JSON array.

2.3 THE API SHALL include the `id`, `outcome`, `players`, `moves`, and `timestamp` fields in every Game Result returned by `GET /api/games`.

### Requirement 3: Leaderboard Endpoint

**User Story:** As a player, I want to see a leaderboard showing win/loss/draw counts so that I can track overall performance across games.

#### Acceptance Criteria

3.1 WHEN a client calls `GET /api/leaderboard`, THE API SHALL respond with HTTP 200 and a JSON array of Leaderboard Entries, one per Player, each containing `player`, `wins`, `losses`, and `draws`.

3.2 WHILE no games have been saved, THE API SHALL respond to `GET /api/leaderboard` with HTTP 200 and a JSON array containing default entries for both `"X"` and `"O"` with all counts set to zero.

3.3 WHEN a game with outcome `"X"` is stored, THE API SHALL increment `wins` for player `"X"` and `losses` for player `"O"` in the leaderboard aggregates.

3.4 WHEN a game with outcome `"O"` is stored, THE API SHALL increment `wins` for player `"O"` and `losses` for player `"X"` in the leaderboard aggregates.

3.5 WHEN a game with outcome `"draw"` is stored, THE API SHALL increment `draws` for both player `"X"` and player `"O"` in the leaderboard aggregates.

### Requirement 4: CORS and API Availability

**User Story:** As a developer, I want the API to be reachable from the frontend dev server so that the two processes can communicate locally without configuration friction.

#### Acceptance Criteria

4.1 THE API SHALL include CORS response headers that permit requests from `http://localhost:5173`.

4.2 THE API SHALL listen on port 3001 by default.

4.3 WHEN the API receives a request for an undefined route, THEN THE API SHALL respond with HTTP 404 and a JSON error message.

### Requirement 5: Frontend Save Result After Each Game

**User Story:** As a player, I want the game to automatically submit results so that I never have to manually trigger a save.

#### Acceptance Criteria

5.1 WHEN the frontend detects a win or draw, THE Frontend SHALL call `POST /api/games` with the outcome, players array, and moves list before the user resets the game.

5.2 IF the `POST /api/games` call fails, THEN THE Frontend SHALL display a non-blocking error notice and SHALL continue to allow the user to reset and play a new game.

5.3 THE Frontend SHALL NOT block game interaction while the API call is in-flight.

### Requirement 6: Frontend Leaderboard Panel

**User Story:** As a player, I want to see the leaderboard on the same page as the game so that I can check standings without navigating away.

#### Acceptance Criteria

6.1 THE Frontend SHALL display a Leaderboard panel beneath the game board showing each player's wins, losses, and draws.

6.2 WHEN a game ends and the result is successfully saved, THE Frontend SHALL refresh the leaderboard data automatically.

6.3 WHERE the neon-glow design system is in use, THE Frontend SHALL style the Leaderboard panel consistently with the existing board and status elements.

6.4 IF the leaderboard API call fails, THEN THE Frontend SHALL display a non-blocking error message in the Leaderboard panel.

### Requirement 7: Frontend Game History Panel

**User Story:** As a player, I want to see a list of recent games on the same page so that I can quickly review past outcomes.

#### Acceptance Criteria

7.1 THE Frontend SHALL display a Game History panel beneath the Leaderboard panel showing the most recent 10 games, newest first.

7.2 WHEN a game ends and the result is successfully saved, THE Frontend SHALL refresh the game history automatically.

7.3 Each game history entry SHALL display the outcome, the timestamp formatted as a human-readable local date and time, and the total number of moves played.

7.4 WHERE the neon-glow design system is in use, THE Frontend SHALL style the Game History panel consistently with the existing board and status elements.

7.5 IF the game history API call fails, THEN THE Frontend SHALL display a non-blocking error message in the Game History panel.
