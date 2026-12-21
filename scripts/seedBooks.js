require('dotenv').config();
const mongoose = require('mongoose');
const Book = require('../models/Book');

const books = [
  { title: 'The Alchemist', author: 'Paulo Coelho', genre: 'Fiction', price: 1450, publishedDate: '1988-01-01', inStock: true },
  { title: 'The Kite Runner', author: 'Khaled Hosseini', genre: 'Historical Fiction', price: 1750, publishedDate: '2003-05-29', inStock: true },
  { title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Classic', price: 1200, publishedDate: '1813-01-28', inStock: true },
  { title: 'Atomic Habits', author: 'James Clear', genre: 'Self Help', price: 2100, publishedDate: '2018-10-16', inStock: true },
  { title: 'The Little Prince', author: 'Antoine de Saint-Exupéry', genre: 'Fantasy', price: 980, publishedDate: '1943-04-06', inStock: true },
  { title: 'A Thousand Splendid Suns', author: 'Khaled Hosseini', genre: 'Historical Fiction', price: 1850, publishedDate: '2007-05-22', inStock: true },
  { title: 'The Hobbit', author: 'J. R. R. Tolkien', genre: 'Fantasy', price: 1950, publishedDate: '1937-09-21', inStock: false },
  { title: 'Educated', author: 'Tara Westover', genre: 'Memoir', price: 1650, publishedDate: '2018-02-20', inStock: true }
];

async function seedBooks() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in .env before seeding books.');
  await mongoose.connect(process.env.MONGODB_URI);
  let added = 0;
  for (const book of books) {
    const result = await Book.updateOne({ title: book.title, author: book.author }, { $setOnInsert: book }, { upsert: true });
    if (result.upsertedCount) added += 1;
  }
  console.log(`Starter catalogue ready: ${added} added, existing books kept.`);
}

seedBooks()
  .catch(error => { console.error(`Could not seed catalogue: ${error.message}`); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
