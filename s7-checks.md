# Session 7 checks: Who Are You?

Fill in the **What I saw** column as you go. Type what Postman **actually** showed, not what it should show.
Commit this file with your code in **Source Control** (messages "S7 Part 1", "S7 Checkpoint 1", and so on). Stay on **main**.

**Before you start a row:** your server runs in the VS Code terminal (`npm start`). Every request is a **POST** with **Body, raw, JSON** in Postman.
Postman shows a `\` before quotes inside a message (`\"memberId\"`). That is normal.
Run **requests/s7-auth-setup.sql** in SSMS again if a check says "Member already has an account" when you did not expect it.

The two test accounts (made by s7-auth-setup.sql):

| Member ID | Password | Role |
|---|---|---|
| 1 | reader2027 | member |
| 2 | staff2027 | staff |

## Part 1

| Row | Send this | You should see | What I saw |
|---|---|---|---|
| 0 | POST `/login` with body `{}` | **400** `"memberId" is required` | |

## Checkpoint 1: Register (TODO 1 and 2)

| Row | Send this | You should see | What I saw |
|---|---|---|---|
| 1 | POST `/register` `{ "memberId": 3, "password": "mypassword1" }` | **201** `{ "MemberID": 3, "Role": "member" }` | |
| 2 | In SSMS: `SELECT * FROM MemberAccount` | Member 3's PasswordHash starts with `$2b$10$`. You cannot see mypassword1 anywhere. | |
| 3 | Send row 1 again | **409** `Member already has an account` | |
| 4 | POST `/register` `{ "memberId": 99, "password": "mypassword1" }` | **404** `Member not found` | |
| 5 | POST `/register` `{ "memberId": 4, "password": "abc" }` | **400** `"password" length must be at least 8 characters long` | |
| 6 | POST `/register` `{ "memberId": 4, "password": "mypassword1", "role": "staff" }` | **400** `"role" is not allowed` | |

## Checkpoint 2: Log In (TODO 3 and 4)

| Row | Send this | You should see | What I saw |
|---|---|---|---|
| 7 | POST `/login` `{ "memberId": 3, "password": "mypassword1" }` | **200** `Logged in`, role `member` | |
| 8 | POST `/login` `{ "memberId": 3, "password": "wrongpass" }` | **401** `Wrong member ID or password` | |
| 9 | POST `/login` `{ "memberId": 99, "password": "mypassword1" }` | **401** `Wrong member ID or password` (the same message as row 8) | |
| 10 | POST `/login` `{ "memberId": 2, "password": "staff2027" }` | **200** `Logged in`, role `staff` | |

## Checkpoint 3: The Token (TODO 5)

| Row | Send this | You should see | What I saw |
|---|---|---|---|
| 11 | Send row 7 again | **200** `{ "token": "eyJ..." }` (a long text with two dots in it) | |
| 12 | Paste the token into jwt.io | PAYLOAD shows `"sub": 3` and `"role": "member"` | |
| 13 | Look at `iat` and `exp` in the PAYLOAD | `exp` is `iat` + 3600 (one hour later) | |
| 14 | Log in as member 2 (row 10), paste that token into jwt.io | PAYLOAD shows `"sub": 2` and `"role": "staff"` | |

## OAL Lab 12: Passwords Done Right (Part A)

For each fix-it in the OAL Lab 12 sheet: name the bug, write the fixed line, and say why in one sentence.

| Row | The bug (in your words) | Your fixed line | Why it matters |
|---|---|---|---|
| L1 | Fix-it 1: | | |
| L2 | Fix-it 2: | | |
| L3 | Fix-it 3: | | |

## Stuck? Find what you see

| You see | Where to look | What to do |
|---|---|---|
| Terminal: `Cannot find module 'bcryptjs'` or `'jsonwebtoken'` | the terminal | Stop the server (Ctrl + C), run `npm install bcryptjs jsonwebtoken`, then `npm start` |
| Terminal: `Cannot find module './controllers/authController'` | the `controllers` folder | `authController.js` must be inside `controllers`, next to `bookController.js` |
| Postman: `Error: connect ECONNREFUSED` | the terminal | The server is not running. Read the error in the terminal, fix it, run `npm start` |
| Postman: `Cannot POST /login` (an HTML page, 404) | server `app.js` | Add the two route lines, save, restart the server |
| **501** `Not finished yet: write TODO n ...` | `controllers/authController.js` | Write TODO n and delete its `return res.status(501)` line |
| **400** `"memberId" is required` when you did send it | Postman Body tab | Choose **raw** and **JSON**, not Text |
| **400** `"password" must be a string` | Postman Body | Put the password in quotes: `"mypassword1"` |
| **500** and terminal `Validation failed for parameter 'passwordHash'` | TODO 1 | You forgot `await` before `bcrypt.hash` |
| SSMS shows `mypassword1` in PasswordHash | TODO 2 | You saved the password, not the hash. Give `createAccount` the variable `hash`. Then run s7-auth-setup.sql and register again |
| Login always says 401, even with the right password | TODO 4, TODO 2 | Check the order: `bcrypt.compare(value.password, account.PasswordHash)`. Then check SSMS: is the column a hash? |
| A wrong password gives 200 | TODO 4 | You forgot `await` before `bcrypt.compare` |
| **500** and terminal `secretOrPrivateKey must have a value` | `.env` | Add `JWT_SECRET=...` to `.env`, save, then restart the server |
| Source Control asks for `user.name` and `user.email` | Part 1 sheet, Fix F | Set them once, then click Commit again |
| Changed `.env` or a `.js` file but nothing changed | the terminal | Stop the server (Ctrl + C) and run `npm start` again |

## Help and AI acknowledgement

Who or what helped you (a classmate, a tutor, an AI tool)? What did it help with?

-
