const { Router } = require('express');

// Route handlers are async so store errors reach the Express error middleware.
module.exports = function createGamesRouter(store) {
  const router = Router();

  // POST /api/games - record a finished game
  router.post('/games', async (req, res) => {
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

    const gameResult = await store.createGame({ outcome, moves });
    res.status(201).json(gameResult);
  });

  // GET /api/games - fetch all games, newest first
  router.get('/games', async (_req, res) => {
    res.json(await store.listGames());
  });

  // GET /api/games/:id - fetch a single game by ID
  router.get('/games/:id', async (req, res) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'id must be a number' });
    }
    const game = await store.getGame(id);
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    res.json(game);
  });

  // GET /api/leaderboard - win/loss/draw counts for X and O
  router.get('/leaderboard', async (_req, res) => {
    const stats = {
      X: { player: 'X', wins: 0, losses: 0, draws: 0 },
      O: { player: 'O', wins: 0, losses: 0, draws: 0 },
    };
    for (const outcome of await store.listOutcomes()) {
      if (outcome === 'X') {
        stats.X.wins++;
        stats.O.losses++;
      } else if (outcome === 'O') {
        stats.O.wins++;
        stats.X.losses++;
      } else {
        stats.X.draws++;
        stats.O.draws++;
      }
    }
    res.json([stats.X, stats.O]);
  });

  return router;
};
