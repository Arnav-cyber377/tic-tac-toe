const { buildApp } = require('./app');
const { createMemoryStore } = require('./store/memory');

const PORT = process.env.PORT || 3001;

const app = buildApp(createMemoryStore());

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
