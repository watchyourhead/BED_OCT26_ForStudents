// Settings for sql.connect(). Still a plain object, not a function.
// The values now come from a .env file (see .env.example), so the password
// is never written in the code or pushed to GitHub.
// This line reads the .env file and puts each setting into process.env.
// It must run BEFORE we read process.env below.
require('dotenv').config();

// Every setting below is read from the .env file by its name,
// e.g. DB_SERVER=localhost in .env becomes process.env.DB_SERVER.
const dbConfig = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Everything in process.env is a string, so parseInt turns "1433"
  // into the number 1433. If DB_PORT is missing, || 1433 uses the
  // SQL Server default port instead.
  port: parseInt(process.env.DB_PORT) || 1433,
  options: {
    trustServerCertificate: true, // local development
  },
};

// Share this object so other files can use it with require('./dbConfig').
module.exports = dbConfig;
