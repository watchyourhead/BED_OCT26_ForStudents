// models/bookModel.js
// Session 6 reference (Checkpoint 2): the Book Model. Database only: no req, no res.
// mssql talks to SQL Server; dbConfig holds our connection settings.
const sql = require('mssql');
const dbConfig = require('../dbConfig');

// All books, or only those whose title contains `title` (Lab 10 search).
// Returns an array; [] when nothing matches.
async function getAllBooks(title) {
  // Declared outside try so that finally can close it.
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    // Make the request first, so we can add an .input() to it only if needed.
    const request = connection.request();
    // Start with the query that returns every book.
    let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
    if (title) {                                      // only when given
      // Add a WHERE clause. LIKE '%' + @title + '%' means
      // "the title contains this text anywhere".
      query += " WHERE Title LIKE '%' + @title + '%'";
      // Bind the search text with a type: sql.VarChar(200) matches the
      // Title column. Bound, so a search can never become SQL.
      request.input('title', sql.VarChar(200), title);
    }
    const result = await request.query(query);
    return result.recordset;
  } finally {
    // Always close the connection, even if the query failed.
    if (connection) await connection.close();
  }
}

// One book. Returns the row, or null if there is no such book.
async function getBookByIsbn(isbn) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      // The ISBN column is char(10): text, exactly 10 characters.
      .input('isbn', sql.Char(10), isbn)
      .query('SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn');
    // First row, or null if the query found nothing.
    return result.recordset[0] || null;
  } finally {
    if (connection) await connection.close();
  }
}

// Two writes, one decision: Book and BookAuthor are both saved, or neither.
// The catch is here ONLY to roll back. Then it rethrows, so the
// Controller's catch still sends the 500.
async function createBook(isbn, title, yearPublish, publisherId, bookCat, authorId) {
  let connection;
  let transaction;
  try {
    connection = await sql.connect(dbConfig);
    // A transaction groups several queries into one "all or nothing" unit.
    transaction = new sql.Transaction(connection);
    await transaction.begin();

    // Write 1: the Book row.
    // transaction.request() (not connection.request()) puts this query
    // INSIDE the transaction.
    const bookResult = await transaction.request()
      // Each value is bound with the type of its column in the table.
      .input('isbn', sql.Char(10), isbn)
      .input('title', sql.VarChar(200), title)
      .input('yearPublish', sql.Char(4), yearPublish)
      .input('publisherId', sql.SmallInt, publisherId)
      .input('bookCat', sql.Char(2), bookCat)
      .query(`INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat)
              OUTPUT INSERTED.*
              VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)`);

    // Write 2: link the book to its author in BookAuthor.
    // Also from transaction.request(), so it is in the same transaction.
    await transaction.request()
      .input('isbn', sql.Char(10), isbn)
      .input('authorId', sql.SmallInt, authorId)
      .query('INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)');

    // Both inserts worked: commit makes them permanent.
    await transaction.commit();                       // both rows, together
    // Send back the new Book row (from OUTPUT INSERTED.* above).
    return bookResult.recordset[0];
  } catch (err) {
    // One of the writes failed (e.g. duplicate ISBN, unknown author).
    // Only roll back if the transaction was actually created.
    if (transaction) {
      try {
        await transaction.rollback();                 // undoes BOTH inserts
      } catch (rollbackErr) {
        console.error('Error rolling back:', rollbackErr);
      }
    }
    // Pass the same error up, so the Controller knows it failed.
    throw err;                                        // the Controller sends the 500
  } finally {
    if (connection) await connection.close();
  }
}

// Share these functions so the Controllers can call them.
module.exports = { getAllBooks, getBookByIsbn, createBook };
