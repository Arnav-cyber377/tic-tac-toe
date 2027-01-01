const express = require('express');
const cors = require('cors');
const createGamesRouter = require('./routes/games.routes');

const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

// Builds the Express app around a store implementation.
// Local dev uses the in-memory store; Lambda uses the DynamoDB store.
function buildApp(store) {
  const app = express();

  app.use(cors({ origin: ALLOWED_ORIGIN }));
  app.use(express.json());

  app.use('/api', createGamesRouter(store));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Express async route handlers throw here instead of crashing the process
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { buildApp };
