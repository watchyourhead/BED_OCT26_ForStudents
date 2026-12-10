// controllers/bookCopyController.js
// Session 6 reference (Checkpoint 1): the BookCopy Controller. Reads req, checks the shape
// with Joi (400), calls the Model with plain values, and turns what the
// Model reports into a status code. No SQL in here.
// Joi is the validation library: we describe what good input looks like,
// and Joi tells us if the input matches.
const Joi = require('joi');
// Two Models: createCopy needs to check the Book table as well.
const bookModel = require('../models/bookModel');
const bookCopyModel = require('../models/bookCopyModel');

// The path: isbn + copyNo together, like the composite key (as Session 4).
// Reads as: "an object with an isbn that is text of exactly 10 characters,
// and a copyNo that is a whole number of at least 1. Both must be there."
const copySchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  copyNo: Joi.number().integer().min(1).required(),
});

// The body of a rate change. Mirrors CHECK (RentalRate >= 2.50).
// Checking here means a bad rate gets a clear 400 BEFORE any SQL runs.
const rateSchema = Joi.object({
  rentalRate: Joi.number().min(2.5).required(),
});

// One schema over the URL and the body together (OAL Lab 11).
// Each rule mirrors a rule BookCopy already enforces.
const addCopySchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  copyNo: Joi.number().integer().min(1).max(255).required(),   // tinyint: 0 to 255
  rentalRate: Joi.number().min(2.5).required(),                 // CHECK (RentalRate >= 2.50)
});

// ---------------------------------------------------------------------
// How we use a schema:
//   const { error, value } = copySchema.validate(something);
// - error: undefined if the input is good; otherwise it describes the
//   problem. error.details[0].message is a readable sentence about it.
// - value: the cleaned input. Joi turns "2" (text from the URL) into 2
//   (a number), so we use value.copyNo, not req.params.copyNo.
// ---------------------------------------------------------------------

// GET /books/:isbn/copies/:copyNo
async function getCopy(req, res) {
  // Take both parts of the key out of the URL.
  const { isbn, copyNo } = req.params;
  try {
    const copy = await bookCopyModel.getCopy(isbn, copyNo);
    // null = no copy with this ISBN and CopyNo -> 404.
    if (copy === null) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT /books/:isbn/copies/:copyNo   body { rentalRate }
async function updateRate(req, res) {
  // Check 1: the path. Here we keep the whole result in "params",
  // so later we read params.error and params.value.
  const params = copySchema.validate(req.params);
  if (params.error) return res.status(400).json({ error: params.error.details[0].message });
  // Check 2: the body. This time we destructure into error and value.
  const { error, value } = rateSchema.validate(req.body);
  if (error) return res.status(400).json({ error: error.details[0].message });
  // Both checks passed, so now (and only now) we touch the database.
  try {
    const copy = await bookCopyModel.updateRate(
      params.value.isbn, params.value.copyNo, value.rentalRate);
    // null = the UPDATE matched no row -> no such copy -> 404.
    if (copy === null) return res.status(404).json({ error: 'Not found' });
    // 200 with the updated row (the Model got it back with OUTPUT INSERTED.*).
    res.status(200).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// DELETE /books/:isbn/copies/:copyNo
async function deleteCopy(req, res) {
  const { isbn, copyNo } = req.params;
  try {
    // true = one copy was removed, false = there was no such copy.
    const deleted = await bookCopyModel.deleteCopy(isbn, copyNo);
    if (deleted === false) return res.status(404).json({ error: 'Not found' });
    // 204 No Content: done, nothing to send back.
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// PUT /books/:isbn/copies/:copyNo/rent
// The order of checks: shape (400) -> row exists (404) -> state (409) -> write (200).
async function rentCopy(req, res) {
  // Shape first: is the path itself valid?
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    // Look before we write. checkAvailable gives back one of three answers:
    //   null  -> no such copy
    //   true  -> on the shelf (Status 'D'), free to rent
    //   false -> already rented out
    const available = await bookCopyModel.checkAvailable(value.isbn, value.copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    // 409 Conflict: the request is fine, but the copy is in the wrong state.
    if (available === false)
      return res.status(409).json({ error: 'Copy is already rented' });
    // All checks passed: now write. Status becomes 'M' (rented).
    await bookCopyModel.markRented(value.isbn, value.copyNo);
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'M' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// PUT /books/:isbn/copies/:copyNo/return
// The rent route the other way round.
async function returnCopy(req, res) {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    const available = await bookCopyModel.checkAvailable(value.isbn, value.copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    // true means it is already on the shelf, so it cannot be returned -> 409.
    if (available === true)
      return res.status(409).json({ error: 'Copy is not rented' });
    // Put it back on the shelf: Status becomes 'D'.
    await bookCopyModel.markReturned(value.isbn, value.copyNo);
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'D' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// POST /books/:isbn/copies   body { copyNo, rentalRate }   (OAL Lab 11)
// Shape first (400), then the book (404), then the copy (409), then write (201).
async function createCopy(req, res) {
  // If the client sent no JSON body, req.body is undefined, and
  // req.body.copyNo would crash. "|| {}" uses an empty object instead.
  const body = req.body || {};            // no JSON body? still a 400
  // Build ONE object from two places (URL and body) and check it all at once.
  const { error, value } = addCopySchema.validate({
    isbn: req.params.isbn,                // from the URL
    copyNo: body.copyNo,                  // from the body
    rentalRate: body.rentalRate,          // from the body
  });
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    // Does the book exist? You cannot add a copy of a book that is not there.
    const book = await bookModel.getBookByIsbn(value.isbn);
    if (book === null) return res.status(404).json({ error: 'Not found' });

    // Is this copy number already used for this book? Then 409 Conflict.
    // ("!== null" means "we DID find a row".)
    const existing = await bookCopyModel.getCopy(value.isbn, value.copyNo);
    if (existing !== null) return res.status(409).json({ error: 'Copy already exists' });

    // Every check passed: insert the new copy. 201 Created, with the new row.
    const copy = await bookCopyModel.addCopy(value.isbn, value.copyNo, value.rentalRate);
    res.status(201).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// Share these functions so app.js can use them in its route lines.
module.exports = { getCopy, updateRate, deleteCopy, rentCopy, returnCopy, createCopy };
