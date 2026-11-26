const Employee = require("../models/Employee");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");
const escapeRegex = require("../utils/escapeRegex");
const { toPublicPath, removeUploadedFile } = require("../utils/files");

const EDITABLE_FIELDS = [
  "first_name",
  "last_name",
  "email",
  "position",
  "salary",
  "date_of_joining",
  "department"
];

function pickEditableFields(source) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (source[field] !== undefined) data[field] = source[field];
  }
  return data;
}

// Loads an employee and enforces ownership.
// 404 -> no employee with that id. 403 -> it belongs to another user.
async function findOwnedEmployee(eid, req) {
  const employee = await Employee.findById(eid);

  if (!employee) {
    throw new AppError(404, "Employee not found.");
  }

  if (employee.user.toString() !== req.user.id) {
    logger.warn("Authorization failed: employee belongs to another user", {
      userId: req.user.id,
      employeeId: eid,
      method: req.method
    });
    throw new AppError(403, "You do not have permission to access this employee.");
  }

  return employee;
}

// GET /api/v1/emp/employees
async function listEmployees(req, res) {
  const employees = await Employee.find({ user: req.user.id }).sort({ created_at: -1 });

  res.status(200).json({
    status: "success",
    message: "Employees retrieved successfully",
    count: employees.length,
    employees
  });
}

// GET /api/v1/emp/employees/search?department=&position=
// Case-insensitive partial match, limited to the caller's own employees.
async function searchEmployees(req, res) {
  const department = String(req.query.department || "").trim();
  const position = String(req.query.position || "").trim();

  const filter = { user: req.user.id };
  if (department) filter.department = { $regex: escapeRegex(department), $options: "i" };
  if (position) filter.position = { $regex: escapeRegex(position), $options: "i" };

  const employees = await Employee.find(filter).sort({ created_at: -1 });

  logger.info("Employee search", { userId: req.user.id, department, position, results: employees.length });

  res.status(200).json({
    status: "success",
    message: employees.length ? "Search completed" : "No employees match your search",
    filters: { department: department || null, position: position || null },
    count: employees.length,
    employees
  });
}

// GET /api/v1/emp/employees/:eid
async function getEmployee(req, res) {
  const employee = await findOwnedEmployee(req.params.eid, req);

  res.status(200).json({
    status: "success",
    message: "Employee retrieved successfully",
    employee
  });
}

// POST /api/v1/emp/employees  (JSON or multipart/form-data with profile_picture)
async function createEmployee(req, res) {
  const data = pickEditableFields(req.body);

  const employee = await Employee.create({
    ...data,
    profile_picture: req.file ? toPublicPath(req.file.filename) : null,
    user: req.user.id
  });

  logger.info("Employee created", { userId: req.user.id, employeeId: employee._id.toString() });

  res.status(201).json({
    status: "success",
    message: "Employee created successfully",
    employee
  });
}

// PUT /api/v1/emp/employees/:eid  (JSON or multipart/form-data)
async function updateEmployee(req, res) {
  const updates = pickEditableFields(req.body);
  const removePicture = req.body.remove_profile_picture === true;

  if (!Object.keys(updates).length && !req.file && !removePicture) {
    throw new AppError(400, "Provide at least one field to update.");
  }

  const employee = await findOwnedEmployee(req.params.eid, req);
  const oldPicture = employee.profile_picture;

  employee.set(updates);
  if (req.file) {
    employee.profile_picture = toPublicPath(req.file.filename);
  } else if (removePicture) {
    employee.profile_picture = null;
  }

  await employee.save();

  // Remove the old file only after the new data is safely saved.
  if (oldPicture && oldPicture !== employee.profile_picture) {
    await removeUploadedFile(oldPicture);
  }

  logger.info("Employee updated", { userId: req.user.id, employeeId: employee._id.toString() });

  res.status(200).json({
    status: "success",
    message: "Employee updated successfully",
    employee
  });
}

// DELETE /api/v1/emp/employees?eid=xxx
async function deleteEmployee(req, res) {
  const employee = await findOwnedEmployee(req.query.eid, req);

  await Employee.deleteOne({ _id: employee._id, user: req.user.id });
  await removeUploadedFile(employee.profile_picture);

  logger.info("Employee deleted", { userId: req.user.id, employeeId: employee._id.toString() });

  res.status(204).end();
}

module.exports = {
  listEmployees,
  searchEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee
};
