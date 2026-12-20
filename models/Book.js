const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true },
  author: { type: String, required: [true, 'Author is required'], trim: true },
  genre: { type: String, trim: true },
  price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price must be zero or greater'] },
  publishedDate: { type: Date },
  inStock: { type: Boolean, default: true }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('Book', bookSchema);
