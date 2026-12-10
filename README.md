# bookcat-api (student copy)

A Node.js and Express backend for the **NP Bookstore** rental counter, built in **BED OCT26** (Backend Development, Ngee Ann Polytechnic).

Use this repo to **revise for the Common Test**. The code has extra comments that explain what each line does. Read the code, predict what it will do, then run it and check.

There are two versions of the project in this repo. Each one is saved as a **tag**:

| Tag | What the code looks like |
|---|---|
| `s6-start` | The end of Labs 6 to 10. **Every route is in one file, `app.js`.** Includes Joi on the copy routes, the rent and return routes, and the title search. |
| `s6-oal-end` | The same app **split into MVC** (Session 6), plus the **Add a Copy** route from OAL Lab 11 (`POST /books/:isbn/copies`). `app.js` only holds the routes. |

Both versions answer every request with the same status codes. Only the way the code is organised changes.

---

## 1. What you need

- **Node.js** (check with `node -v` in a terminal)
- **Git** (check with `git --version`)
- **VS Code**
- **SQL Server** with the **NPBookstore** database set up (you made it with `NPBookstore_Setup.sql`, from the Databases module)
- A SQL Server **login and password**, the same one you set up in the Session 1 OAL. Mac students on Docker: use the login and password from your Docker setup.

## 2. Get the code

Open a terminal in the folder where you keep your projects, then:

```bash
git clone <the repo URL from your tutor>
cd bookcat-api-students
npm install
```

`npm install` downloads Express, mssql, Joi and dotenv into a `node_modules` folder. You only need to do it once.

## 3. Set up your `.env` file

The app reads your database login from a file called `.env`. This file is **never** pushed to GitHub (it is listed in `.gitignore`), so every student makes their own.

**Step 1. Make a copy of `.env.example` and name the copy `.env`.**

- In VS Code: right-click `.env.example` → **Copy**, then right-click an empty space in the Explorer → **Paste**, then rename the copy to exactly `.env`.
- Or in a terminal, in the project folder:
  - Windows (PowerShell): `copy .env.example .env`
  - Mac: `cp .env.example .env`

Check: `.env` sits **next to** `app.js` (in the same folder), not inside another folder.

**Step 2. Open `.env` and fill in your own values.**

```
DB_SERVER=localhost
DB_DATABASE=NPBookstore
DB_USER=your_login
DB_PASSWORD=your_password
DB_PORT=1433
```

Rules for this file:

- One setting per line: `NAME=value`.
- **No spaces** around the `=`.
- **No quotes** around the values.
- `DB_DATABASE` must match the database name in SQL Server exactly: `NPBookstore` (no space).
- Change only `DB_USER` and `DB_PASSWORD` unless your tutor tells you otherwise.

**Step 3. Save the file.** You do not need to do this again when you switch tags (see section 5). `.env` is not part of any tag, so it stays where it is.

> **Never** commit `.env` or remove it from `.gitignore`. It holds your password.

### If it does not connect

| What you see | What it usually means |
|---|---|
| `Login failed for user ...` | Wrong `DB_USER` or `DB_PASSWORD`, or SQL Server logins (mixed mode) are not turned on. See the Session 1 OAL setup. |
| `Failed to connect to localhost:1433` / `ESOCKET` | SQL Server is not running, or TCP/IP is turned off. Mac: is your Docker container running? |
| `Cannot open database "NPBookstore"` | The database is missing or the name is spelt differently. Run `NPBookstore_Setup.sql` again, or fix `DB_DATABASE`. |
| `The "config.server" property is required` | `.env` was not found or not read. The file is not called exactly `.env` (Windows sometimes saves it as `.env.txt`), or it is in the wrong folder. |
| `Cannot find module 'express'` | You have not run `npm install` yet. |

## 4. Run it

```bash
npm start
```

You should see `bookcat-api listening on http://localhost:3000`. Leave this terminal open. To stop the server, press **Ctrl + C**.

Try these in a browser:

- <http://localhost:3000/> → `Hello from bookcat-api!` (no database needed)
- <http://localhost:3000/authors> → a list of authors (the database is working)
- <http://localhost:3000/books?title=a> → books with "a" in the title

For `POST`, `PUT` and `DELETE`, use Postman, or the VS Code **REST Client** extension with the files in `requests/` (these are the requests from the class demos). Some of them say to run a `.sql` file first, to set up the test rows.

> After you change any code, stop the server (**Ctrl + C**) and run `npm start` again.

## 5. Switch between the two tags

Run all of these in a terminal **inside the project folder**. Stop the server first.

```bash
# See which tags there are
git tag

# Switch to the one-file version
git switch --detach s6-start

# Switch to the MVC version (with Add a Copy)
git switch --detach s6-oal-end

# Go back to the latest version (main is the same as s6-oal-end)
git switch main
```

(`git checkout s6-start` does the same job, if you know that command already.)

After you switch, you will see the message **"detached HEAD"**. That is normal. It means you are looking at a saved snapshot, not at a branch. Your `.env` and `node_modules` stay as they are, so you can run `npm start` straight away.

### Compare the two versions without switching

```bash
# Which files changed between the two tags?
git diff --stat s6-start s6-oal-end

# Show exactly what changed in app.js
git diff s6-start s6-oal-end -- app.js

# Print one file from a tag (here, the one-file app.js)
git show s6-start:app.js
```

In VS Code you can also open two files side by side: right-click a file → **Select for Compare**, then right-click the other → **Compare with Selected**.

### Practise on your own branch

To change code and keep your changes, make a branch from a tag:

```bash
git switch -c my-practice s6-start
```

Now you can edit and commit as normal. The tags themselves never change.

### "Your local changes would be overwritten"

Git will not switch while you have unsaved (uncommitted) changes. Either:

- keep them: `git stash` (bring them back later with `git stash pop`), or
- throw them away: `git restore .` (this cannot be undone)

---

## 6. Revising for the Common Test

### About the test

- **90 minutes**, on **Examena**, on your own laptop. Install the latest Examena before the day.
- **Open book**: you may use the lesson slides **you downloaded beforehand**. There is **no internet**, so download everything you want before the test, including this repo if you want to read it.
- You **do not run code** in the test. You read code shown as pictures, predict what it does, explain it, put code blocks in order and fix lines.
- It covers **Sessions 1 to 5, plus the Add a Copy route** from Session 6 (OAL Lab 11).
- A list of status codes is given at the start of the test.
- More details: the **Common Test Revision** slides, and the practice paper on Examena (see Brightspace).

The best way to use this repo for revision is the same loop you used in class: **read → predict → check → explain**. Before you send a request, **say out loud which status code you expect and why**. Then send it and check.

### Every route does the same five things

Most questions come back to this order. Find it in every Controller in `s6-oal-end`:

| Step | Ask | If not | Where to see it |
|---|---|---|---|
| 1. Shape | Is the input in the right form? (Joi, `parseInt`) | **400** | `copySchema.validate(...)` in `bookCopyController.js` |
| 2. Exists | Is the row there? | **404** | `if (copy === null)` |
| 3. State | Is the change allowed right now? | **409** | `rentCopy`: `if (available === false)` |
| 4. Write | Do the change | | `bookCopyModel.markRented(...)` |
| 5. Reply | Send the right code and body | **200 / 201 / 204** | `res.status(201).json(copy)` |
| Anything throws | | **500** | every `catch` block |

`createCopy` (Add a Copy) is a good one to study: it has all five steps, in order, and it uses two Models.

### Status codes used in this project

| Code | Meaning | Example in this repo |
|---|---|---|
| 200 OK | It worked, here is the data | `GET /books/:isbn` |
| 201 Created | A new row was added | `POST /authors`, `POST /books/:isbn/copies` |
| 204 No Content | It worked, nothing to send back (`.send()`, not `.json()`) | `DELETE /authors/:id` |
| 400 Bad Request | The input is the wrong shape | `GET /authors/abc` |
| 404 Not Found | No such row | `GET /authors/9999` |
| 409 Conflict | The request is fine, but the row is in the wrong state | rent a copy that is already rented |
| 500 Internal Server Error | Something broke on the server or in the database | the database is not running |

Note: some routes send the message `'Internal server error'` and some send `'Database error'`. What matters is the **status code**, not the message.

### Where to find each topic

| Topic | Look at |
|---|---|
| Routes, `req.params`, `req.query`, `req.body` | `app.js` (both tags) |
| Connect, query, close in `finally` | Any route in `s6-start` `app.js`; any function in `models/` in `s6-oal-end` |
| Bound inputs with `.input()` and types (`sql.Char(10)`, `sql.TinyInt`, `sql.SmallMoney`) | `models/bookCopyModel.js` |
| `recordset`, `recordset[0] \|\| null`, `rowsAffected` | `models/authorModel.js` |
| `OUTPUT INSERTED.*` | `createAuthor`, `updateRate`, `addCopy` |
| Search with `?title=` | `getAllBooks` in `bookModel.js` |
| Transactions (begin, commit, rollback) | `createBook` in `models/bookModel.js` |
| Joi schemas, `{ error, value }`, `value.*` | top of `controllers/bookCopyController.js` |
| One Joi schema over the URL and the body | `addCopySchema` and `createCopy` |
| MVC: who does what | compare `s6-start` `app.js` with the `s6-oal-end` files |
| `module.exports` and `require` | the last line and first lines of each file |

### MVC: who does what

| File | Does | Never does |
|---|---|---|
| `app.js` (routes) | Says which URL goes to which Controller function | SQL, status codes |
| Controller | Reads `req`, checks input, calls the Model, picks the status code, sends `res` | SQL |
| Model | Runs the SQL, returns a row, `null`, `true`/`false`, or throws | `req`, `res`, status codes |

### Try these with the code open

1. Pick any route in `s6-start` `app.js`. Find where the same code ended up in `s6-oal-end`. Which lines went to the Controller and which went to the Model?
2. In `rentCopy`, what does `checkAvailable` give back for each of these: no such copy, a free copy, a rented copy? Which status code does each one lead to?
3. In `createBook`, why do **both** inserts use `transaction.request()`? What happens to the Book row if the BookAuthor insert fails?
4. In `createCopy`, why is the order 400 → 404 → 409 → 201, and not the other way round?
5. Why do Models have `try` and `finally` but **no** `catch` (except `createBook`)? Where does the error go?
6. Send `PUT /books/<isbn>/copies/<copyNo>` with `{ "rentalRate": 1 }`, then with `{}`, then with `{ "rentalRate": 3.5 }`. Predict each status code first.

If you cannot answer one, read the comments in that file, then run the request and check.
