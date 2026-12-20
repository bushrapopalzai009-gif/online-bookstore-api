const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/Book');

const router = express.Router();
const isValidId = (id) => mongoose.isValidObjectId(id);
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

// GET /api/books?author=xyz&genre=abc&page=1&limit=10
router.get('/', asyncRoute(async (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;
  if (page < 1 || limit < 1 || limit > 100) {
    return res.status(400).json({ error: 'page must be >= 1 and limit must be between 1 and 100' });
  }
  const filter = {};
  for (const field of ['author', 'genre']) {
    const term = typeof req.query[field] === 'string' ? req.query[field].trim() : '';
    if (term) filter[field] = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  }
  const [books, total] = await Promise.all([
    Book.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Book.countDocuments(filter)
  ]);
  res.status(200).json({ data: books, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
}));

router.get('/:id', asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid book ID' });
  const book = await Book.findById(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.status(200).json({ data: book });
}));

router.post('/', asyncRoute(async (req, res) => {
  const { title, author, price } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof author !== 'string' || !author.trim() || price === undefined || price === null || price === '') {
    return res.status(400).json({ error: 'title, author, and price are required' });
  }
  const book = await Book.create(req.body);
  res.status(201).json({ data: book });
}));

router.put('/:id', asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid book ID' });
  const { title, author, price } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof author !== 'string' || !author.trim() || price === undefined || price === null || price === '') {
    return res.status(400).json({ error: 'title, author, and price are required for an update' });
  }
  const book = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.status(200).json({ data: book });
}));

router.delete('/:id', asyncRoute(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ error: 'Invalid book ID' });
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.status(200).json({ message: 'Book deleted successfully', data: book });
}));

module.exports = router;
