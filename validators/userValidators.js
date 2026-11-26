const { body } = require("express-validator");

// Password rule shared with the React signup form:
// 8-64 characters with at least one letter and one number.
const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

const signupRules = [
  body("username")
    .exists({ values: "falsy" }).withMessage("Username is required").bail()
    .isString().withMessage("Username must be text").bail()
    .trim()
    .isLength({ min: 3, max: 30 }).withMessage("Username must be 3-30 characters").bail()
    .matches(/^[A-Za-z0-9_.]+$/).withMessage("Username may only contain letters, numbers, _ and ."),
  body("email")
    .exists({ values: "falsy" }).withMessage("Email is required").bail()
    .isString().withMessage("Email must be text").bail()
    .trim()
    .isEmail().withMessage("Please provide a valid email address").bail()
    .isLength({ max: 100 }).withMessage("Email is too long")
    .toLowerCase(),
  body("password")
    .exists({ values: "falsy" }).withMessage("Password is required").bail()
    .isString().withMessage("Password must be text").bail()
    .matches(PASSWORD_RULE)
    .withMessage("Password must be 8-64 characters and include at least one letter and one number")
];

// Login accepts { username, password } OR { email, password }.
const loginRules = [
  body().custom((value) => {
    const hasUsername = typeof value?.username === "string" && value.username.trim();
    const hasEmail = typeof value?.email === "string" && value.email.trim();
    if (!hasUsername && !hasEmail) {
      throw new Error("Username or email is required");
    }
    return true;
  }),
  body("username").optional().isString().withMessage("Username must be text").trim(),
  body("email").optional().isString().withMessage("Email must be text").trim().toLowerCase(),
  body("password")
    .exists({ values: "falsy" }).withMessage("Password is required").bail()
    .isString().withMessage("Password must be text")
];

module.exports = { signupRules, loginRules, PASSWORD_RULE };
