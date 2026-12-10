// =====================================================================
// SESSION 6 FALLBACK STARTER  (BED OCT26)
// The app.js you should have after Labs 6 to 10: every route still in
// this one file, three helpers pulled out (checkAvailable, markRented,
// markReturned), Joi on the copy routes, and the Lab 10 search.
// Use it only if your own app.js fails Checkpoint 0 at 0:15:
//   1. Commit what you have: "S6 start (broken)".
//   2. Replace your app.js with this file (keep your own dbConfig.js).
//   3. Commit "S6 fallback start", then split THIS file.
// Needs: npm install express mssql joi dotenv, and your dbConfig.js.
// =====================================================================

// Load the libraries this file uses. require() brings in code from
// another file or from a package in node_modules.
// express: builds the web server and its routes.
const express = require('express');
// mssql: lets Node talk to SQL Server.
const sql = require('mssql');
// Our own connection settings (server, database, user, password...).
// './' means "start from the folder this file is in".
const dbConfig = require('./dbConfig');
const Joi = require('joi'); // Session 4: validation (npm install joi)

// Create the app (our server). We add routes to it below.
const app = express();
// The port number the server listens on: http://localhost:3000
const port = 3000;

// Lets routes read JSON sent in the request body as req.body.
// This line must come before the routes.
app.use(express.json());

// Session 1 OAL: the first two routes.
// GET / : send back a plain text greeting. Good for checking the server runs.
app.get('/', (req, res) => {
  res.send('Hello from bookcat-api!');
});

// A fixed list kept in memory (not in the database).
const categories = [
  { id: 1, name: 'Fiction' },
  { id: 2, name: 'Science' },
  { id: 3, name: 'History' },
];

// GET /categories : send the list above back as JSON.
app.get('/categories', (req, res) => {
  res.json(categories);
});

// ---------------------------------------------------------------------
// Session 2 IPL: routes that read and write the Author table in the
// NP Bookstore database (AuthorID smallint, Name varchar(50)).
// Every route follows the same shape:
//   read the request, connect, run the query, send a response,
//   and always close the connection in finally.
// ---------------------------------------------------------------------

// GET /authors: all authors.
// "async" lets us use "await" inside, to wait for the database.
// req = what the client sent us. res = what we send back.
app.get('/authors', async (req, res) => {
  // Declared OUTSIDE try, so that finally (at the bottom) can see it too.
  let connection;
  try {
    // Open a connection to the database using our settings.
    connection = await sql.connect(dbConfig);
    // Make a request on that connection and run the SQL.
    const result = await connection
      .request()
      .query('SELECT AuthorID, Name FROM Author');
    // result.recordset is the array of rows. 200 OK, sent as JSON.
    res.status(200).json(result.recordset);
  } catch (err) {
    // Something went wrong (e.g. the database is not running).
    // Log the real error for us, send a general message to the client.
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    // finally ALWAYS runs: after success, after an error, even after return.
    // So the connection is always closed.
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// GET /authors/:id: one author.
// ':id' is a route parameter: GET /authors/7 gives req.params.id = "7".
app.get('/authors/:id', async (req, res) => {
  // req.params.id is always a string, so convert it first.
  const authorId = parseInt(req.params.id);
  // parseInt('abc') gives NaN (Not a Number) -> the client's mistake -> 400.
  // "return" stops the route here, so no query runs.
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    // Bind our value to @id in the SQL below. The value is sent apart
    // from the SQL text, so it can never run as SQL (no SQL injection).
    request.input('id', authorId);
    const result = await request.query(
      'SELECT AuthorID, Name FROM Author WHERE AuthorID = @id'
    );
    // recordset[0] is the first row. No row -> undefined -> 404 Not Found.
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    // Same closing block as GET /authors above.
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// POST /authors: add an author.
// No NP Bookstore primary key is IDENTITY, so the client sends the id.
// A duplicate id breaks the primary key and ends up in catch as a 500.
app.post('/authors', async (req, res) => {
  // Destructuring: take id and name out of req.body in one line.
  // Same as: const id = req.body.id; const name = req.body.name;
  const { id, name } = req.body;

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    // One .input() for each @value in the SQL.
    request.input('id', id);
    request.input('name', name);
    const result = await request.query(
      'INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)'
    );
    // OUTPUT INSERTED.* returns the row exactly as stored.
    // 201 Created: a new row was added.
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// PUT /authors/:id: change an author's name.
// The URL (req.params) picks the row. The body (req.body) carries the new value.
app.put('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  const { name } = req.body;

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    request.input('name', name);
    const result = await request.query(
      'UPDATE Author SET Name = @name WHERE AuthorID = @id'
    );
    // An UPDATE that matches no row is not an error to SQL Server,
    // so the route has to check.
    // rowsAffected[0] = how many rows the UPDATE changed.
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    // Build the reply ourselves from the values we already have.
    res.status(200).json({ AuthorID: authorId, Name: name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// DELETE /authors/:id: remove an author.
// An author who is referenced in BookAuthor is refused by the foreign key,
// which ends up in catch as a 500.
app.delete('/authors/:id', async (req, res) => {
  const authorId = parseInt(req.params.id);
  if (isNaN(authorId)) {
    return res.status(400).json({ error: 'Invalid id' });
  }

  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('id', authorId);
    const result = await request.query(
      'DELETE FROM Author WHERE AuthorID = @id'
    );
    // 0 rows deleted -> there was no such author -> 404.
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    // 204 means success with no body, so this is the one response without .json().
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// Lab 6 and Lab 10: Book routes
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// GET /books  and  GET /books?title=...
//
// ?title= is optional. Check first: no title, no WHERE clause.
// The title is still bound with .input(), so a search never becomes SQL.
// ---------------------------------------------------------------------
app.get('/books', async (req, res) => {
  // req.query holds what comes after the ? in the URL.
  // GET /books?title=harry -> title is "harry". GET /books -> undefined.
  const { title } = req.query;
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    // Make the request first, so we can add an .input() only if needed.
    const request = connection.request();
    // Start with the query that returns every book.
    let query = 'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book';
    if (title) {                                                       // only when given
      // LIKE '%' + @title + '%' means "the title contains this text anywhere".
      query += " WHERE Title LIKE '%' + @title + '%'";
      // This time .input() also gets a TYPE: sql.VarChar(200) matches
      // the Title column in the table.
      request.input('title', sql.VarChar(200), title);
    }
    const result = await request.query(query);
    res.status(200).json(result.recordset);                            // [] is still 200
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// GET /books/:isbn
// The ISBN is text: bind it with sql.Char(10), never parseInt.
// An empty recordset means 404.
// ---------------------------------------------------------------------
app.get('/books/:isbn', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    // char(10) = text of exactly 10 characters, like "0000000003".
    request.input('isbn', sql.Char(10), req.params.isbn);
    const result = await request.query(
      'SELECT ISBN, Title, YearPublish, PublisherID, BookCat FROM Book WHERE ISBN = @isbn'
    );
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// POST /books
// Two writes, one decision: Book and BookAuthor are both saved, or
// neither is. BOTH requests come from transaction.request().
// ---------------------------------------------------------------------
app.post('/books', async (req, res) => {
  // Take all six values out of the body in one line.
  const { isbn, title, yearPublish, publisherId, bookCat, authorId } = req.body;
  let connection;
  let transaction;
  try {
    connection = await sql.connect(dbConfig);
    // A transaction groups several queries into one "all or nothing" unit.
    transaction = new sql.Transaction(connection);
    await transaction.begin();

    // Write 1: the Book row. Each value is bound with its column's type.
    const bookRequest = transaction.request();          // <-- inside the transaction
    bookRequest.input('isbn', sql.Char(10), isbn);
    bookRequest.input('title', sql.VarChar(200), title);
    bookRequest.input('yearPublish', sql.Char(4), yearPublish);
    bookRequest.input('publisherId', sql.SmallInt, publisherId);
    bookRequest.input('bookCat', sql.Char(2), bookCat);
    const bookResult = await bookRequest.query(
      `INSERT INTO Book (ISBN, Title, YearPublish, PublisherID, BookCat)
       OUTPUT INSERTED.*
       VALUES (@isbn, @title, @yearPublish, @publisherId, @bookCat)`
    );

    // Write 2: link the book to its author in BookAuthor.
    const authorRequest = transaction.request();        // <-- inside the transaction
    authorRequest.input('isbn', sql.Char(10), isbn);
    authorRequest.input('authorId', sql.SmallInt, authorId);
    await authorRequest.query(
      'INSERT INTO BookAuthor (ISBN, AuthorID) VALUES (@isbn, @authorId)'
    );

    // Both inserts worked: commit makes them permanent.
    await transaction.commit();                         // both rows, together
    res.status(201).json(bookResult.recordset[0]);
  } catch (err) {
    // One of the writes failed (e.g. duplicate ISBN, unknown author).
    console.error(err);
    // Only roll back if the transaction was actually created.
    if (transaction) {
      try {
        await transaction.rollback();                   // undoes BOTH inserts
      } catch (rollbackErr) {
        console.error('Error rolling back:', rollbackErr);
      }
    }
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// Lab 7: one copy of a book (ISBN + CopyNo together)
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// GET /books/:isbn/copies/:copyNo
// A composite key: ISBN and CopyNo together find one BookCopy row.
// Both are bound, and the WHERE uses both.
// ---------------------------------------------------------------------
app.get('/books/:isbn/copies/:copyNo', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    // Two route parameters, two inputs. CopyNo is tinyint (0 to 255).
    request.input('isbn', sql.Char(10), req.params.isbn);
    request.input('copyNo', sql.TinyInt, req.params.copyNo);
    const result = await request.query(
      `SELECT ISBN, CopyNo, RentalRate, Status
       FROM BookCopy
       WHERE ISBN = @isbn AND CopyNo = @copyNo`
    );
    if (!result.recordset[0]) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.status(200).json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// DELETE /books/:isbn/copies/:copyNo
// Both parts of the key in the WHERE, so exactly one copy goes.
// ---------------------------------------------------------------------
app.delete('/books/:isbn/copies/:copyNo', async (req, res) => {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const request = connection.request();
    request.input('isbn', sql.Char(10), req.params.isbn);
    request.input('copyNo', sql.TinyInt, req.params.copyNo);
    const result = await request.query(
      'DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo'
    );
    // 0 rows deleted -> no such copy -> 404.
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Not found' });
    }
    // 204 No Content: done, nothing to send back.
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// ---------------------------------------------------------------------
// Labs 8 and 9: Joi schemas, helpers, rate, rent and return
// ---------------------------------------------------------------------

// ---------------------------------------------------------------------
// Joi schemas
// copySchema checks the PATH (isbn + copyNo together, like the composite
// key). rateSchema checks the BODY of the rate change.
// Path values arrive as strings; Joi turns "2" into 2 and hands the clean
// values back in `value`.
// ---------------------------------------------------------------------
// Reads as: "an object with an isbn that is text of exactly 10 characters,
// and a copyNo that is a whole number of at least 1. Both must be there."
const copySchema = Joi.object({
  isbn: Joi.string().length(10).required(),
  copyNo: Joi.number().integer().min(1).required(),
});

// Checking the rate here gives a clear 400 BEFORE any SQL runs.
const rateSchema = Joi.object({
  rentalRate: Joi.number().min(2.5).required(),   // mirrors CHECK (RentalRate >= 2.50)
});

// ---------------------------------------------------------------------
// Helpers: one looks, one writes
// No req, no res: helpers only talk to the database. Any error they hit
// goes up to the route's catch.
// ---------------------------------------------------------------------
// Each helper: open a connection, run ONE query, close it in finally.
// No catch here on purpose, so an error goes up to the route.
// The .input() calls are chained one after another (same as calling
// request.input() on separate lines).

// Looks. null = no such copy, true = free (Status 'D'), false = taken.
async function checkAvailable(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('SELECT Status FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
    // No rows found -> the copy does not exist.
    if (result.recordset.length === 0) return null;
    // Compare the Status: 'D' gives true, anything else gives false.
    return result.recordset[0].Status === 'D';
  } finally {
    if (connection) await connection.close();
  }
}

// Writes: rented.
// Sets Status to 'M' (rented). Returns nothing.
async function markRented(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection
      .request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query("UPDATE BookCopy SET Status = 'M' WHERE ISBN = @isbn AND CopyNo = @copyNo");
  } finally {
    if (connection) await connection.close();
  }
}

// Writes: back on the shelf.
// Same as markRented, but sets Status back to 'D' (available).
async function markReturned(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection
      .request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query("UPDATE BookCopy SET Status = 'D' WHERE ISBN = @isbn AND CopyNo = @copyNo");
  } finally {
    if (connection) await connection.close();
  }
}

// Writes: a new rental rate. Returns the updated row, or null if no such copy.
async function updateRate(isbn, copyNo, rentalRate) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection
      .request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      // OUTPUT INSERTED.* on an UPDATE sends back the row AFTER the change.
      // If no row matched, nothing comes back.
      .query(
        `UPDATE BookCopy SET RentalRate = @rentalRate
         OUTPUT INSERTED.*
         WHERE ISBN = @isbn AND CopyNo = @copyNo`
      );
    // The updated row, or null if nothing matched.
    return result.recordset[0] || null;
  } finally {
    if (connection) await connection.close();
  }
}

// ---------------------------------------------------------------------
// PUT /books/:isbn/copies/:copyNo/rent
//
// Check the shape (Joi, 400), check the row (404), check the state (409),
// and only then write (200). Any database failure: your own 500.
// ---------------------------------------------------------------------
app.put('/books/:isbn/copies/:copyNo/rent', async (req, res) => {
  // error: undefined if the path is good; otherwise it says what is wrong.
  // value: the cleaned path values (copyNo is now a number).
  const { error, value } = copySchema.validate(req.params);          // shape first
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    const available = await checkAvailable(value.isbn, value.copyNo);  // look
    if (available === null) return res.status(404).json({ error: 'Not found' });
    // 409 Conflict: the request is fine, but the copy is in the wrong state.
    if (available === false) return res.status(409).json({ error: 'Copy is already rented' });
    await markRented(value.isbn, value.copyNo);                        // then write
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'M' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ---------------------------------------------------------------------
// PUT /books/:isbn/copies/:copyNo/return
// The rent route the other way round.
// ---------------------------------------------------------------------
app.put('/books/:isbn/copies/:copyNo/return', async (req, res) => {
  const { error, value } = copySchema.validate(req.params);
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    const available = await checkAvailable(value.isbn, value.copyNo);
    if (available === null) return res.status(404).json({ error: 'Not found' });
    // true means it is already on the shelf, so it cannot be returned -> 409.
    if (available === true) return res.status(409).json({ error: 'Copy is not rented' });
    await markReturned(value.isbn, value.copyNo);
    res.status(200).json({ ISBN: value.isbn, copyNo: value.copyNo, Status: 'D' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// ---------------------------------------------------------------------
// PUT /books/:isbn/copies/:copyNo
//
// Joi checks the body BEFORE any query: 1.00 -> 400, {} -> 400,
// 3.50 -> 200. The database's CHECK constraint is still there behind it.
// ---------------------------------------------------------------------
app.put('/books/:isbn/copies/:copyNo', async (req, res) => {
  // Check 1: the path. We keep the whole result in "params",
  // so we read params.error and params.value.
  const params = copySchema.validate(req.params);
  if (params.error) return res.status(400).json({ error: params.error.details[0].message });
  // Check 2: the body.
  const { error, value } = rateSchema.validate(req.body);              // body first
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    // Both checks passed, so now we touch the database.
    const copy = await updateRate(params.value.isbn, params.value.copyNo, value.rentalRate);
    if (!copy) return res.status(404).json({ error: 'Not found' });
    res.status(200).json(copy);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Start the server. Express keeps waiting for requests on the port.
// The arrow function runs once, when the server is ready.
app.listen(port, () => {
  console.log(`bookcat-api listening on http://localhost:${port}`);
});
