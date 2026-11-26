const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");
const escapeRegex = require("../utils/escapeRegex");

const BCRYPT_ROUNDS = 12;

// Usernames are unique regardless of letter case.
function usernamePattern(username) {
  return new RegExp(`^${escapeRegex(username)}$`, "i");
}

function publicUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    created_at: user.created_at
  };
}

// POST /api/v1/user/signup
async function signup(req, res) {
  const { username, email, password } = req.body;

  const existing = await User.findOne({
    $or: [{ username: usernamePattern(username) }, { email }]
  });

  if (existing) {
    logger.warn("Signup rejected: user already exists");
    throw new AppError(409, "A user with this username or email already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ username, email, password: hashedPassword });

  logger.info("User registered", { userId: user._id.toString() });

  res.status(201).json({
    status: "success",
    message: "User registered successfully",
    user: publicUser(user)
  });
}

// POST /api/v1/user/login  (username + password OR email + password)
async function login(req, res) {
  const { username, email, password } = req.body;

  const filter = email ? { email } : { username: usernamePattern(username) };
  const user = await User.findOne(filter).select("+password");

  // Same message for "no such user" and "wrong password" so attackers can't
  // find out which usernames exist.
  const valid = user && (await bcrypt.compare(password, user.password));
  if (!valid) {
    logger.warn("Login failed: invalid credentials", { by: email ? "email" : "username" });
    throw new AppError(401, "Invalid username/email or password.");
  }

  const token = jwt.sign(
    { userId: user._id.toString(), username: user.username },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  logger.info("Login successful", { userId: user._id.toString() });

  res.status(200).json({
    status: "success",
    message: "Login successful",
    token,
    expires_in: config.jwtExpiresIn,
    user: publicUser(user)
  });
}

module.exports = { signup, login };
