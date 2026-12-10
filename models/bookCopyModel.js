// models/bookCopyModel.js
// Session 6 reference (Checkpoint 1): the BookCopy Model. Talks to the database only:
// no req, no res, no status codes. It reports a fact (a row, null,
// true, false) or throws, and the Controller picks the answer.
// mssql talks to SQL Server; dbConfig holds our connection settings.
const sql = require('mssql');
const dbConfig = require('../dbConfig');

// ---------------------------------------------------------------------
// Every function below follows the same pattern:
//   open a connection -> run ONE query -> return a result -> close
// The connection is closed in finally, so it closes even on an error.
// Errors are not caught here: they go up to the Controller's catch.
//
// Every value is bound with .input(name, type, value) and used in the
// SQL as @name. The type matches the BookCopy column:
//   ISBN char(10) -> sql.Char(10)      CopyNo tinyint -> sql.TinyInt
//   RentalRate smallmoney -> sql.SmallMoney
// One copy is found by ISBN AND CopyNo together (a composite key),
// so every WHERE uses both.
// ---------------------------------------------------------------------

// Looks. null = no such copy, true = free (Status 'D'), false = taken.
async function checkAvailable(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query(`SELECT Status FROM BookCopy
              WHERE ISBN = @isbn
              AND CopyNo = @copyNo`);
    // No rows found -> the copy does not exist.
    if (result.recordset.length === 0) return null;
    // Compare the Status: 'D' gives true, anything else gives false.
    return result.recordset[0].Status === 'D';
  } finally {
    if (connection) await connection.close();
  }
}

// Writes: rented.
// Sets Status to 'M' (rented). Returns nothing: the Controller has
// already checked the copy exists and is free.
async function markRented(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    await connection.request()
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
    await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query("UPDATE BookCopy SET Status = 'D' WHERE ISBN = @isbn AND CopyNo = @copyNo");
  } finally {
    if (connection) await connection.close();
  }
}

// One copy. Returns the row, or null if there is no such copy.
async function getCopy(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query(`SELECT ISBN, CopyNo, RentalRate, Status
              FROM BookCopy
              WHERE ISBN = @isbn AND CopyNo = @copyNo`);
    // First row, or null if nothing matched.
    return result.recordset[0] || null;
  } finally {
    if (connection) await connection.close();
  }
}

// Writes: a new rental rate. Returns the updated row, or null if no such copy.
async function updateRate(isbn, copyNo, rentalRate) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      // OUTPUT INSERTED.* on an UPDATE sends back the row AFTER the change.
      // If no row matched, nothing comes back.
      .query(`UPDATE BookCopy SET RentalRate = @rentalRate
              OUTPUT INSERTED.*
              WHERE ISBN = @isbn AND CopyNo = @copyNo`);
    return result.recordset[0] || null;
  } finally {
    if (connection) await connection.close();
  }
}

// Deletes one copy. Returns true if a row went, false if there was none.
async function deleteCopy(isbn, copyNo) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .query('DELETE FROM BookCopy WHERE ISBN = @isbn AND CopyNo = @copyNo');
    // rowsAffected[0] = how many rows were deleted (1 or 0).
    return result.rowsAffected[0] > 0;
  } finally {
    if (connection) await connection.close();
  }
}

// Adds a copy (OAL Lab 11). Returns the new row.
// Status 'D' = available. DateIn is set here, not left to the column
// default: DEFAULT GETDATE() into a smalldatetime rounds to the nearest
// minute, so about half the time it lands in the future and
// CHECK (DateIn <= GETDATE()) refuses it (error 547, a 500).
async function addCopy(isbn, copyNo, rentalRate) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('isbn', sql.Char(10), isbn)
      .input('copyNo', sql.TinyInt, copyNo)
      .input('rentalRate', sql.SmallMoney, rentalRate)
      // CAST(GETDATE() AS date) = today's date with no time (midnight),
      // which is never in the future, so the CHECK always accepts it.
      .query(`INSERT INTO BookCopy
                (ISBN, CopyNo, RentalRate, Status, DateIn)
              OUTPUT INSERTED.*
              VALUES (@isbn, @copyNo, @rentalRate, 'D',
                      CAST(GETDATE() AS date))`);
    // The new row, as stored (from OUTPUT INSERTED.*).
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

// Share these functions so the Controller can call them.
module.exports = {
  getCopy, checkAvailable, markRented, markReturned, updateRate, deleteCopy, addCopy };
