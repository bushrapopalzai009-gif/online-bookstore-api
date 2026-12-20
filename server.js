require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const booksRouter = require('./routes/books');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl} ${new Date().toISOString()}`);
  next();
});
app.use('/api/books', booksRouter);
app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` }));
app.use((err, req, res, next) => {
  console.error(err);
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err)
    return res.status(400).json({ error: 'Invalid JSON request body' });
  if (err.name === 'ValidationError' || err.name === 'CastError')
    return res.status(400).json({ error: err.message });
  if (err.code === 11000)
    return res.status(400).json({ error: 'A book with this value already exists' });
  res.status(500).json({ error: 'Internal server error' });
});

// Connect to MongoDB (cached for serverless)
let connected = false;
async function connectDB() {
  if (connected) return;
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(process.env.MONGODB_URI);
  connected = true;
}

// Vercel: wrap every request to ensure DB is connected
const handler = async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    console.error('DB connection error:', err.message);
    return res.status(500).json({ error: 'Database connection failed' });
  }
  app(req, res);
};

// Local dev: start server normally
if (process.env.NODE_ENV !== 'production') {
  const port = process.env.PORT || 3000;
  connectDB()
    .then(() => app.listen(port, () => console.log(`Server listening on http://localhost:${port}`)))
    .catch((err) => console.error('MongoDB connection failed:', err.message));
}

module.exports = handler;
