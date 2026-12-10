// controllers/authorController.js
// Session 6 reference (Checkpoint 3): the Author Controller.
// Reads req, checks the id, calls the Model, picks the status code.
// Load the Author Model. The Controller never writes SQL itself:
// it asks the Model to do the database work.
const authorModel = require('../models/authorModel');

// ---------------------------------------------------------------------
// Every Controller function has the same shape:
//   1. Read what the client sent (req.params, req.query, req.body).
//   2. Check it. Bad input -> 400, and stop (return).
//   3. Call the Model inside try. "await" waits for the database.
//   4. Turn what the Model returns into a status code and a reply.
//   5. If anything throws, catch sends a 500.
// "async" lets us use "await" inside the function.
// ---------------------------------------------------------------------

// GET /authors
async function getAllAuthors(req, res) {
  try {
    // Ask the Model for every author. We get back an array of rows.
    const authors = await authorModel.getAllAuthors();
    // 200 OK, and the array goes back as JSON.
    res.status(200).json(authors);
  } catch (err) {
    // Something went wrong in the database (e.g. it is not running).
    // Log the real error for us, send a general message to the client.
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// GET /authors/:id
async function getAuthorById(req, res) {
  const authorId = parseInt(req.params.id);   // req.params.id is always a string
  // parseInt('abc') gives NaN (Not a Number). That is the client's mistake,
  // so 400 Bad Request. "return" stops the function here.
  if (isNaN(authorId)) return res.status(400).json({ error: 'Invalid id' });
  try {
    const author = await authorModel.getAuthorById(authorId);
    // The Model returns null when no row has this id -> 404 Not Found.
    if (author === null) return res.status(404).json({ error: 'Not found' });
    // Otherwise we found it -> 200 with the row.
    res.status(200).json(author);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// POST /authors   body { id, name }
async function createAuthor(req, res) {
  // Destructuring: take id and name out of req.body in one line.
  // Same as: const id = req.body.id; const name = req.body.name;
  const { id, name } = req.body;
  try {
    const author = await authorModel.createAuthor(id, name);
    // 201 Created: a new row was added. Send the new row back.
    res.status(201).json(author);
  } catch (err) {
    // e.g. the id is already used (primary key) -> the Model throws.
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT /authors/:id   body { name }
async function updateAuthor(req, res) {
  // The URL picks WHICH author. The body carries the NEW name.
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) return res.status(400).json({ error: 'Invalid id' });
  const { name } = req.body;
  try {
    // The Model returns true if a row changed, false if no such author.
    const updated = await authorModel.updateAuthor(authorId, name);
    if (updated === false) return res.status(404).json({ error: 'Not found' });
    // Build the reply ourselves from the values we already have.
    res.status(200).json({ AuthorID: authorId, Name: name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// DELETE /authors/:id
async function deleteAuthor(req, res) {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) return res.status(400).json({ error: 'Invalid id' });
  try {
    // true = a row was removed, false = there was no such author.
    const deleted = await authorModel.deleteAuthor(authorId);
    if (deleted === false) return res.status(404).json({ error: 'Not found' });
    // 204 No Content: it worked, and there is nothing to send back.
    // So we use .send() with no body, not .json().
    res.status(204).send();
  } catch (err) {
    // e.g. the author is still linked to a book in BookAuthor:
    // the foreign key refuses the delete, so the Model throws.
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Share these functions so app.js can use them in its route lines.
module.exports = { getAllAuthors, getAuthorById, createAuthor, updateAuthor, deleteAuthor };
