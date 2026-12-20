# Tech Stack

## Frontend
- **React 18** with **TypeScript 5**
- **Vite 4** as the dev server and bundler (`@vitejs/plugin-react`)
- No UI component library — all styling is hand-written CSS (`App.css`, `index.css`)

## Backend
- **Node.js** with **Express 4** (CommonJS, plain JavaScript)
- **cors** package — CORS is locked to `http://localhost:5173`
- In-memory store only; no database or file persistence

## API
- Base URL: `http://localhost:3001`
- `POST /api/games` — record a finished game
- `GET  /api/games` — fetch all games (newest first)
- `GET  /api/leaderboard` — fetch win/loss/draw counts for X and O
- `404` catch-all returns `{ error: 'Not found' }`

## Common Commands

| Task | Directory | Command |
|---|---|---|
| Start frontend dev server | `tic-tac-toe/` | `npm run dev` |
| Build frontend for production | `tic-tac-toe/` | `npm run build` |
| Preview production build | `tic-tac-toe/` | `npm run preview` |
| Start backend server | `tic-tac-toe/server/` | `npm run dev` |
| Install frontend deps | `tic-tac-toe/` | `npm install` |
| Install backend deps | `tic-tac-toe/server/` | `npm install` |

The frontend runs on port **5173** and the backend on port **3001**. Both must be running together for full functionality.
