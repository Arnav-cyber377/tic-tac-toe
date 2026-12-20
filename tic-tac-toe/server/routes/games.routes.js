const { Router } = require('express');

const router = Router();

// In-memory store (shared across all route handlers in this file)
const games = [];
let nextId = 1;

// POST /api/games — record a finished game
router.post('/', (req, res) => {
  const { outcome, moves } = req.body;

  if (outcome === undefined) {
    return res.status(400).json({ error: 'outcome is required' });
  }
  if (outcome !== 'X' && outcome !== 'O' && outcome !== 'draw') {
    return res.status(400).json({ error: 'outcome must be "X", "O", or "draw"' });
  }
  if (!Array.isArray(moves)) {
    return res.status(400).json({ error: 'moves must be an array' });
  }

  const gameResult = {
    id: nextId++,
    outcome,
    players: ['X', 'O'],
    moves,
    timestamp: new Date().toISOString(),
  };
  games.push(gameResult);
  res.status(201).json(gameResult);
});

// GET /api/games — fetch all games, newest first
router.get('/', (_req, res) => {
  res.json([...games].reverse());
});

// GET /api/games/:id — fetch a single game by ID
router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be a number' });
  }
  const game = games.find((g) => g.id === id);
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }
  res.json(game);
});

// GET /api/leaderboard — win/loss/draw counts for X and O
router.get('/leaderboard', (_req, res) => {
  const stats = {
    X: { player: 'X', wins: 0, losses: 0, draws: 0 },
    O: { player: 'O', wins: 0, losses: 0, draws: 0 },
  };
  for (const game of games) {
    if (game.outcome === 'X') {
      stats.X.wins++;
      stats.O.losses++;
    } else if (game.outcome === 'O') {
      stats.O.wins++;
      stats.X.losses++;
    } else {
      stats.X.draws++;
      stats.O.draws++;
    }
  }
  res.json([stats.X, stats.O]);
});

module.exports = router;
