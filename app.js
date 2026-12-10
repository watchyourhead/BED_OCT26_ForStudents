// =====================================================================
// SESSION 6 REFERENCE SPLIT  (branch solutions/s06-reference)
// The Lab 10 fallback starter, split one table at a time, one commit
// per checkpoint. app.js now holds only requires, express.json(), one
// line per route and listen. No SQL, no status codes. Messages are
// kept as the starter wrote them: only the status codes are compared.
// =====================================================================

// ---------------------------------------------------------------------
// STUDENT NOTES: how this project is organised (MVC)
//
//   app.js        -> the ROUTES. "Which URL goes to which function?"
//   controllers/  -> the CONTROLLERS. Read the request (req), check it,
//                    call the Model, pick the status code, send the reply.
//   models/       -> the MODELS. Talk to the database (SQL) and nothing
//                    else. They never see req or res.
//
// A request travels like this:
//   client -> app.js (route) -> Controller -> Model -> database
//   and the answer goes back the same way.
// ---------------------------------------------------------------------

// Load Express, the library that lets us build a web server and routes.
const express = require('express');
// Load our three Controllers. Each one is an object full of functions,
// one function per route (see module.exports at the bottom of each file).
// './' means "start from the folder this file is in".
const authorController = require('./controllers/authorController');
const bookController = require('./controllers/bookController');
const bookCopyController = require('./controllers/bookCopyController');

// Create the app (our server). We add routes to it below.
const app = express();
// The port number the server listens on: http://localhost:3000
const port = 3000;

// Lets routes read JSON sent in the request body as req.body.
// This line must come before the routes.
app.use(express.json());

// Session 1 OAL: the first two routes (no database, so they may stay here).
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
// How to read one route line:
//
//   app.get('/authors/:id', authorController.getAuthorById);
//       |        |                     |
//    method    path        the Controller function that runs
//
// - The method (get, post, put, delete) is the HTTP verb.
// - ':id' is a route parameter. Whatever is in that part of the URL
//   arrives in the Controller as req.params.id
//   (e.g. GET /authors/7 -> req.params.id is "7", a string).
// - We pass the function itself, WITHOUT () after it. Express calls it
//   for us later, with (req, res), when a matching request arrives.
// ---------------------------------------------------------------------

// Session 2: Authors (S6 Checkpoint 3)
// Five routes for the Author table: read all, read one, add, change, remove.
app.get('/authors', authorController.getAllAuthors);
app.get('/authors/:id', authorController.getAuthorById);
app.post('/authors', authorController.createAuthor);
app.put('/authors/:id', authorController.updateAuthor);
app.delete('/authors/:id', authorController.deleteAuthor);

// Lab 6 and Lab 10: Book (S6 Checkpoint 2)
// GET /books also handles the search GET /books?title=... (same path,
// the ?title= part is read in the Controller from req.query).
app.get('/books', bookController.getAllBooks);
app.get('/books/:isbn', bookController.getBookByIsbn);
app.post('/books', bookController.createBook);

// Labs 7 to 9: BookCopy (S6 Checkpoint 1)
// One copy is found by TWO values together: the ISBN and the CopyNo
// (a composite key). So both are in the path: /books/:isbn/copies/:copyNo
app.get('/books/:isbn/copies/:copyNo', bookCopyController.getCopy);
app.put('/books/:isbn/copies/:copyNo', bookCopyController.updateRate);
app.delete('/books/:isbn/copies/:copyNo', bookCopyController.deleteCopy);
// /rent and /return are actions on one copy, so they sit under that copy.
app.put('/books/:isbn/copies/:copyNo/rent', bookCopyController.rentCopy);
app.put('/books/:isbn/copies/:copyNo/return', bookCopyController.returnCopy);

// OAL Lab 11: Add a Copy
// POST to the list of copies of one book = add a new copy to that book.
// No :copyNo in the path: the new copy number comes in the body.
app.post('/books/:isbn/copies', bookCopyController.createCopy);

// Start the server. Express keeps waiting for requests on the port.
// The arrow function runs once, when the server is ready.
app.listen(port, () => {
  console.log(`bookcat-api listening on http://localhost:${port}`);
});
