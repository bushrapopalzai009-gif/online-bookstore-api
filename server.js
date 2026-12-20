require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const booksRouter = require('./routes/books');

const app = express();
const PORT = process.env.PORT || 5100;
let databaseConnection;

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Cache-Control', 'no-store');
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

async function connectDatabase(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();

  if (!process.env.MONGODB_URI) {
    return res.status(503).json({ message: 'Set MONGODB_URI in the environment to connect MongoDB.' });
  }

  try {
    if (!databaseConnection) {
      databaseConnection = mongoose.connect(process.env.MONGODB_URI).catch((error) => {
        databaseConnection = null;
        throw error;
      });
    }
    await databaseConnection;
    next();
  } catch (error) {
    error.status = 503;
    next(error);
  }
}

app.get('/', (req, res) => {
  res.sendFile(require('path').join(__dirname, 'public', 'index.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, service: 'areej-books-api', database: mongoose.connection.readyState === 1 ? 'connected' : 'not-connected' });
});

app.get('/api', (req, res) => res.json({ name: 'AREEJ BOOKS API', version: '1.0.0', endpoints: ['/api/health', '/api/books'] }));

app.use('/api/books', connectDatabase, booksRouter);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((error, req, res, next) => {
  console.error(error.message);
  if (res.headersSent) return next(error);
  const status = error.status || (error.type === 'entity.too.large' ? 413 : error.type === 'entity.parse.failed' ? 400 : error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500);
  res.status(status).json({
    success: false,
    message: status === 500 ? 'A server or database error occurred.' : error.message
  });
});

// Vercel runs the exported Express app. Locally, start the normal HTTP server.
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AREEJ BOOKS API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
