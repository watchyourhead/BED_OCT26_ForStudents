// controllers/bookController.js
// Session 6 reference (Checkpoint 2): the Book Controller. Reads req, calls the Model with
// plain values, picks the status code. No SQL in here.
// Load the Book Model, which holds all the SQL for the Book table.
const bookModel = require('../models/bookModel');

// GET /books  and  GET /books?title=...
async function getAllBooks(req, res) {
  // req.query holds what comes after the ? in the URL.
  // GET /books?title=harry -> title is "harry".
  // GET /books             -> title is undefined (no search).
  const { title } = req.query;
  try {
    // The Model decides: no title = all books, a title = only matches.
    const books = await bookModel.getAllBooks(title);
    res.status(200).json(books);                      // [] is still 200
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// GET /books/:isbn
async function getBookByIsbn(req, res) {
  // The ISBN stays a string (it is text, like "0000000003"), so no parseInt.
  const { isbn } = req.params;
  try {
    const book = await bookModel.getBookByIsbn(isbn);
    // null from the Model = no book with this ISBN -> 404.
    if (book === null) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(book);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /books   body { isbn, title, yearPublish, publisherId, bookCat, authorId }
async function createBook(req, res) {
  // Take all six values out of the body in one line.
  const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
  try {
    // Pass plain values to the Model (not req). The Model saves the Book
    // row AND the BookAuthor row together, in one transaction.
    const book = await bookModel.createBook(
      isbn, title, yearPublish, publisherId, bookCat, authorId);
    // 201 Created, with the new Book row.
    res.status(201).json(book);
  } catch (err) {
    // If either insert failed, the Model already rolled back BOTH,
    // then threw the error up to here.
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Share these functions so app.js can use them in its route lines.
module.exports = { getAllBooks, getBookByIsbn, createBook };
