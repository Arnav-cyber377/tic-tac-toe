# Project Structure

```
Kattam zero/
└── tic-tac-toe/           # All application code lives here
    ├── src/
    │   ├── App.tsx        # Root component — game state, board rendering, layout
    │   ├── App.css        # All component styles
    │   ├── main.tsx       # React entry point
    │   ├── index.css      # Global / reset styles
    │   ├── api/
    │   │   └── gameApi.ts # Fetch wrappers + shared TypeScript types (GameResult, Move, etc.)
    │   ├── components/
    │   │   ├── Leaderboard.tsx  # Win/loss/draw table for X and O
    │   │   └── GameHistory.tsx  # Scrollable list of recent games
    │   └── hooks/
    │       └── useGameApi.ts    # Custom hook — owns all API state (leaderboard, history, errors)
    ├── server/
    │   └── index.js       # Express server — in-memory store, three REST endpoints
    ├── public/            # Static assets served by Vite
    ├── index.html         # Vite HTML entry point
    ├── vite.config.ts
    ├── tsconfig.json
    └── tsconfig.node.json
```

## Conventions

- **Types are defined in `api/gameApi.ts`** and imported elsewhere with `import type`. Do not redefine shared types in components.
- **Game logic (win detection, board state) lives in `App.tsx`**, hoisted outside the component function so it doesn't reallocate on every render.
- **Pure helper functions** (badge classnames, formatters) are hoisted outside their component for the same reason.
- **API calls go through `useGameApi`** — components never call `gameApi.ts` directly.
- The server uses **CommonJS** (`require`/`module.exports`); the frontend uses **ES modules**.
- There is no test framework configured yet.
