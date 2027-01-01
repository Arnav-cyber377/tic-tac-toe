// In-memory store for local development.
class MemoryStore {
  constructor() {
    this.games = [];
    this.nextId = 1;
  }

  async createGame({ outcome, moves }) {
    const game = {
      id: this.nextId++,
      outcome,
      players: ['X', 'O'],
      moves,
      timestamp: new Date().toISOString(),
    };
    this.games.push(game);
    return game;
  }

  async listGames() {
    return [...this.games].reverse();
  }

  async getGame(id) {
    return this.games.find((g) => g.id === id) || null;
  }

  async listOutcomes() {
    return this.games.map((g) => g.outcome);
  }
}

module.exports = { createMemoryStore: () => new MemoryStore() };
