const { body, param, query } = require("express-validator");

const NAME_RULE = /^[A-Za-z][A-Za-z\s'.-]*$/;

// Builds the rule set for create (all fields required) or update (optional).
function employeeFieldRules({ required }) {
  const field = (name, label) => {
    const chain = body(name);
    return required
      ? chain.exists({ values: "falsy" }).withMessage(`${label} is required`).bail()
      : chain.optional();
  };

  return [
    field("first_name", "First name")
      .isString().bail().trim()
      .isLength({ min: 1, max: 50 }).withMessage("First name must be 1-50 characters").bail()
      .matches(NAME_RULE).withMessage("First name may only contain letters, spaces, ' . and -"),
    field("last_name", "Last name")
      .isString().bail().trim()
      .isLength({ min: 1, max: 50 }).withMessage("Last name must be 1-50 characters").bail()
      .matches(NAME_RULE).withMessage("Last name may only contain letters, spaces, ' . and -"),
    field("email", "Email")
      .isString().bail().trim()
      .isEmail().withMessage("Please provide a valid email address").bail()
      .isLength({ max: 100 }).withMessage("Email is too long")
      .toLowerCase(),
    field("position", "Position")
      .isString().bail().trim()
      .isLength({ min: 2, max: 50 }).withMessage("Position must be 2-50 characters"),
    field("department", "Department")
      .isString().bail().trim()
      .isLength({ min: 2, max: 50 }).withMessage("Department must be 2-50 characters"),
    field("salary", "Salary")
      .isFloat({ gt: 0, max: 10000000 })
      .withMessage("Salary must be a positive number up to 10,000,000")
      .toFloat(),
    field("date_of_joining", "Date of joining")
      .isISO8601({ strict: true }).withMessage("Date of joining must be a valid date (YYYY-MM-DD)").bail()
      .custom((value) => {
        const date = new Date(value);
        const max = new Date();
        max.setFullYear(max.getFullYear() + 1);
        if (date.getFullYear() < 1950 || date > max) {
          throw new Error("Date of joining must be between 1950 and one year from today");
        }
        return true;
      }),
    // Only used on update: "true" removes the current picture.
    body("remove_profile_picture").optional().isBoolean().withMessage("remove_profile_picture must be true or false").toBoolean(),
    // The owner always comes from the JWT; reject attempts to set it.
    body("user").not().exists().withMessage("The owner of an employee cannot be set by the client")
  ];
}

const eidParam = [param("eid").isMongoId().withMessage("Invalid employee ID")];

const deleteRules = [
  query("eid")
    .exists({ values: "falsy" }).withMessage("Employee ID (eid) query parameter is required").bail()
    .isMongoId().withMessage("Invalid employee ID")
];

const searchRules = [
  query("department")
    .optional()
    .isString().withMessage("Department must be text").bail()
    .trim()
    .isLength({ max: 50 }).withMessage("Department search must be 50 characters or fewer"),
  query("position")
    .optional()
    .isString().withMessage("Position must be text").bail()
    .trim()
    .isLength({ max: 50 }).withMessage("Position search must be 50 characters or fewer"),
  query().custom((value, { req }) => {
    const department = String(req.query.department || "").trim();
    const position = String(req.query.position || "").trim();
    if (!department && !position) {
      throw new Error("Provide a department and/or position to search");
    }
    return true;
  })
];

module.exports = {
  createRules: employeeFieldRules({ required: true }),
  updateRules: [...eidParam, ...employeeFieldRules({ required: false })],
  eidParam,
  deleteRules,
  searchRules
};
