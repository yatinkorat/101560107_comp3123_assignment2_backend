const express = require("express");
const { signup, login } = require("../controllers/userController");
const { signupRules, loginRules } = require("../validators/userValidators");
const validate = require("../middleware/validate");
const { loginLimiter, signupLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

// Express 5 forwards rejected promises from async handlers to the error handler.
router.post("/signup", signupLimiter, signupRules, validate, signup);
router.post("/login", loginLimiter, loginRules, validate, login);

module.exports = router;
