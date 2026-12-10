// models/authorModel.js
// Session 6 reference (Checkpoint 3): the Author Model.
// The Session 2 queries, moved here unchanged. Database only: no req, no res.
// mssql is the library that lets Node talk to SQL Server.
const sql = require('mssql');
// Our connection settings (server, database, user, password...).
// '../' means "go up one folder", because this file is inside models/.
const dbConfig = require('../dbConfig');

// ---------------------------------------------------------------------
// Every Model function has the same shape:
//   let connection;                 declared OUTSIDE try, so finally can see it
//   try {
//     connection = await sql.connect(dbConfig);   open a connection
//     ... run the query, return the result ...
//   } finally {
//     if (connection) await connection.close();   ALWAYS close it
//   }
// "finally" runs whether the query worked or threw an error.
// There is no catch here on purpose: an error goes up to the
// Controller, and the Controller's catch sends the 500.
// ---------------------------------------------------------------------

// All authors. Returns an array.
async function getAllAuthors() {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .query('SELECT AuthorID, Name FROM Author');
    // result.recordset is the array of rows the query found.
    return result.recordset;
  } finally {
    if (connection) await connection.close();
  }
}

// One author. Returns the row, or null if there is no such author.
async function getAuthorById(id) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      // .input('id', id) binds our value to @id in the SQL below.
      // The value is sent separately from the SQL text, so it can never
      // be run as SQL (this is what stops SQL injection).
      .input('id', id)
      .query('SELECT AuthorID, Name FROM Author WHERE AuthorID = @id');
    // recordset[0] is the first row. If there is none, it is undefined,
    // and "|| null" turns that into null for the Controller to check.
    return result.recordset[0] || null;
  } finally {
    if (connection) await connection.close();
  }
}

// Adds an author. Returns the new row. A duplicate id throws (primary key).
async function createAuthor(id, name) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', id)
      .input('name', name)
      // OUTPUT INSERTED.* makes the INSERT send back the new row,
      // exactly as it was stored.
      .query('INSERT INTO Author (AuthorID, Name) OUTPUT INSERTED.* VALUES (@id, @name)');
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

// Changes a name. Returns true if a row changed, false if there was none.
async function updateAuthor(id, name) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', id)
      .input('name', name)
      .query('UPDATE Author SET Name = @name WHERE AuthorID = @id');
    // rowsAffected[0] = how many rows the UPDATE changed.
    // An UPDATE that matches nothing is NOT an error to SQL Server,
    // so we turn the count into true/false for the Controller.
    return result.rowsAffected[0] > 0;
  } finally {
    if (connection) await connection.close();
  }
}

// Removes an author. Returns true if a row went, false if there was none.
// An author still in BookAuthor is refused by the foreign key: that throws.
async function deleteAuthor(id) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('id', id)
      .query('DELETE FROM Author WHERE AuthorID = @id');
    // Same idea as updateAuthor: 1 row deleted -> true, 0 rows -> false.
    return result.rowsAffected[0] > 0;
  } finally {
    if (connection) await connection.close();
  }
}

// Share these functions so the Controller can call them.
module.exports = { getAllAuthors, getAuthorById, createAuthor, updateAuthor, deleteAuthor };
