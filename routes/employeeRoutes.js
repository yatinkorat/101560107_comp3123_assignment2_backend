const express = require("express");
const authenticateToken = require("../middleware/auth");
const validate = require("../middleware/validate");
const { uploadProfilePicture } = require("../middleware/upload");
const controller = require("../controllers/employeeController");
const rules = require("../validators/employeeValidators");

const router = express.Router();

// Every employee route requires a valid JWT.
router.use(authenticateToken);

router.get("/employees", controller.listEmployees);

// Must be declared before "/employees/:eid", otherwise "search" would be
// treated as an employee id.
router.get("/employees/search", rules.searchRules, validate, controller.searchEmployees);

router.post("/employees", uploadProfilePicture, rules.createRules, validate, controller.createEmployee);

router.get("/employees/:eid", rules.eidParam, validate, controller.getEmployee);

router.put("/employees/:eid", uploadProfilePicture, rules.updateRules, validate, controller.updateEmployee);

router.delete("/employees", rules.deleteRules, validate, controller.deleteEmployee);

module.exports = router;
