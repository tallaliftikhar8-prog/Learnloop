require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { connect } = require('./db');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET is missing or too short. Set a random secret (at least 32 characters) in your .env file.');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((v) => v.trim()) : true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'LearnLoop', database: require('mongoose').connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.use('/api', require('./routes'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Endpoint not found' }));

// Monolith: the same Node process also serves the built React app
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
} else {
  app.get('/', (req, res) => res.send(
    'LearnLoop API is running. Build the frontend first: npm run build (or use npm run dev).'));
}

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.name === 'CastError') return res.status(404).json({ message: 'Not found' });
  if (err.name === 'ValidationError')
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
connect()
  .then(async () => {
    if (process.env.AUTO_SEED !== 'false') await require('./seed').seedIfEmpty();
    app.listen(PORT, () => console.log(`LearnLoop running at http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('\nCould not connect to MongoDB:', e.message);
    console.error('Start MongoDB locally, or put your Atlas connection string in .env (MONGO_URI).\n');
    process.exit(1);
  });
