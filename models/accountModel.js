// models/accountModel.js
// Session 8 (prepared for you): the MemberAccount Model.
// It only talks to the database: no req, no res, no status codes.
// It reports a fact (a row or null) or throws, like every other Model.
const sql = require('mssql');
const dbConfig = require('../dbConfig');

// ---------------------------------------------------------------------
// The MemberAccount table (made by s8-auth-setup.sql):
//   MemberID      smallint     the member this account belongs to
//   PasswordHash  varchar(60)  the bcrypt hash. NEVER the password.
//   Role          varchar(10)  'member' or 'staff'
// One member has at most one account (MemberID is the primary key).
// Members register and log in with EmailAddr, a column of the Member table.
// ---------------------------------------------------------------------

// Is there a member with this email (in the Member table)? For register.
// Returns { MemberID, Name } or null.
async function getMemberByEmail(email) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('email', sql.VarChar(50), email)
      .query('SELECT MemberID, Name FROM Member WHERE EmailAddr = @email');
    if (result.recordset.length === 0) return null;
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

// The account of one member (by MemberID), for register.
// Returns { MemberID, PasswordHash, Role } or null.
async function getAccount(memberId) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('memberId', sql.SmallInt, memberId)
      .query(`SELECT MemberID, PasswordHash, Role FROM MemberAccount
              WHERE MemberID = @memberId`);
    if (result.recordset.length === 0) return null;
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

// The account of the member with this email, for login.
// The email is in the Member table and the hash is in the MemberAccount table,
// so the query JOINs the two tables on MemberID.
// Returns { MemberID, PasswordHash, Role } or null.
async function getAccountByEmail(email) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('email', sql.VarChar(50), email)
      .query(`SELECT a.MemberID, a.PasswordHash, a.Role
              FROM MemberAccount a
              JOIN Member m ON m.MemberID = a.MemberID
              WHERE m.EmailAddr = @email`);
    if (result.recordset.length === 0) return null;
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

// Saves a new account. You give it the HASH, never the password.
// The Role is not a parameter: the table's DEFAULT makes it 'member'.
// Staff accounts are only made by the database team (an UPDATE in SQL).
// Returns { MemberID, Role } of the new account.
async function createAccount(memberId, passwordHash) {
  let connection;
  try {
    connection = await sql.connect(dbConfig);
    const result = await connection.request()
      .input('memberId', sql.SmallInt, memberId)
      .input('passwordHash', sql.VarChar(60), passwordHash)
      .query(`INSERT INTO MemberAccount (MemberID, PasswordHash)
              OUTPUT INSERTED.MemberID, INSERTED.Role
              VALUES (@memberId, @passwordHash)`);
    return result.recordset[0];
  } finally {
    if (connection) await connection.close();
  }
}

module.exports = { getMemberByEmail, getAccount, getAccountByEmail, createAccount };
