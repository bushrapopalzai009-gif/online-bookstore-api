const express = require('express');
const Book = require('../models/Book');

const router = express.Router();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateBook(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a JSON object.';
  }
  if (typeof body.title !== 'string' || !body.title.trim()) return 'Title is required.';
  if (typeof body.author !== 'string' || !body.author.trim()) return 'Author is required.';
  if (body.price === undefined || body.price === null || body.price === '') return 'Price is required.';
  if (!Number.isFinite(Number(body.price)) || Number(body.price) < 0) return 'Price must be a non-negative number.';
  return null;
}

// GET /api/books?author=xyz&genre=abc&page=1&limit=10
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.author) filter.author = { $regex: escapeRegex(req.query.author), $options: 'i' };
    if (req.query.genre) filter.genre = { $regex: escapeRegex(req.query.genre), $options: 'i' };
    if (req.query.q) {
      const term = escapeRegex(req.query.q.trim());
      filter.$or = [{ title: { $regex: term, $options: 'i' } }, { author: { $regex: term, $options: 'i' } }];
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const sortOptions = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, title: { title: 1 }, price: { price: 1 }, '-price': { price: -1 } };
    const sort = sortOptions[req.query.sort] || sortOptions.newest;
    const [books, total] = await Promise.all([
      Book.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Book.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: books,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!require('mongoose').isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid book id.' });
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const validationError = validateBook(req.body);
    if (validationError) return res.status(400).json({ message: validationError });
    const book = await Book.create(req.body);
    res.status(201).json(book);
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    if (!require('mongoose').isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid book id.' });
    const validationError = validateBook(req.body);
    if (validationError) return res.status(400).json({ message: validationError });
    const book = await Book.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.status(200).json(book);
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (!require('mongoose').isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid book id.' });
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    res.status(200).json({ message: 'Book deleted successfully.', book });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
