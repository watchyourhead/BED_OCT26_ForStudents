// controllers/authController.js
// Session 8: Who Are You? The Auth Controller.
// You write TODO 1 to 5 in this file. Everything else is prepared.
//
//   TODO 1 and 2  (Checkpoint 1)  register: hash the password, save the account
//   TODO 3 and 4  (Checkpoint 2)  login: find the account, compare the password
//   TODO 5        (Checkpoint 3)  login: give back a token
//
// Each TODO has a line that starts with "return res.status(501)".
// Delete that line when you write the TODO.
const Joi = require('joi');
// bcryptjs turns a password into a hash, and checks a password against a hash.
const bcrypt = require('bcryptjs');
// jsonwebtoken makes the token (a JWT) that the member gets after logging in.
const jwt = require('jsonwebtoken');
const accountModel = require('../models/accountModel');

// What a good register or login body looks like:
//   { "memberId": 3, "password": "mypassword1" }
// The password must be 8 to 72 characters (bcrypt only reads the first 72).
const registerSchema = Joi.object({
  memberId: Joi.number().integer().min(1).required(),
  password: Joi.string().min(8).max(72).required(),
});
// For login we do not check the length: a wrong password is just wrong (401).
const loginSchema = Joi.object({
  memberId: Joi.number().integer().min(1).required(),
  password: Joi.string().required(),
});

// One message for BOTH "no such account" and "wrong password".
// If we said which one was wrong, a stranger could find out who has an account.
const LOGIN_FAILED = 'Wrong member ID or password';

// POST /register   body { memberId, password }
// Order: shape (400) -> member exists (404) -> no account yet (409) -> save (201)
async function register(req, res) {
  // No JSON body? req.body is undefined. "|| {}" turns that into a 400.
  const { error, value } = registerSchema.validate(req.body || {});
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    const member = await accountModel.getMember(value.memberId);
    if (member === null) return res.status(404).json({ error: 'Member not found' });
    const existing = await accountModel.getAccount(value.memberId);
    if (existing !== null) return res.status(409).json({ error: 'Member already has an account' });

    // TODO 1 (Checkpoint 1): hash the password.
    //   Make a variable called hash. Use bcrypt.hash with cost 10.
    //   (The cost is how much work it takes to make one hash.)
    return res.status(501).json({ error: 'Not finished yet: write TODO 1 in controllers/authController.js' });

    // TODO 2 (Checkpoint 1): save the account, then answer 201.
    //   Give accountModel.createAccount the member ID and the HASH.
    //   Send 201 with the account it gives back.
    return res.status(501).json({ error: 'Not finished yet: write TODO 2 in controllers/authController.js' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

// POST /login   body { memberId, password }
// Order: shape (400) -> find the account (401) -> compare (401) -> answer (200)
async function login(req, res) {
  const { error, value } = loginSchema.validate(req.body || {});
  if (error) return res.status(400).json({ error: error.details[0].message });
  try {
    // TODO 3 (Checkpoint 2): find the account.
    //   Make a variable called account. Use accountModel.getAccount.
    //   No account (null)? Answer 401 with LOGIN_FAILED.
    return res.status(501).json({ error: 'Not finished yet: write TODO 3 in controllers/authController.js' });

    // TODO 4 (Checkpoint 2): compare the password with the hash.
    //   Make a variable called match. Use bcrypt.compare.
    //   No match (false)? Answer 401 with LOGIN_FAILED.
    return res.status(501).json({ error: 'Not finished yet: write TODO 4 in controllers/authController.js' });

    // TODO 5 (Checkpoint 3): make a token and send it back.
    //   Replace the next line (the 'Logged in' answer).
    res.status(200).json({ message: 'Logged in', memberId: account.MemberID, role: account.Role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
}

module.exports = { register, login };
