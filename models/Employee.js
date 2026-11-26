const mongoose = require("mongoose");

const employeeSchema = new mongoose.Schema(
  {
    first_name: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      maxlength: 50
    },
    last_name: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      maxlength: 50
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      maxlength: 100,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"]
    },
    position: {
      type: String,
      required: [true, "Position is required"],
      trim: true,
      maxlength: 50
    },
    salary: {
      type: Number,
      required: [true, "Salary is required"],
      min: [1, "Salary must be a positive number"]
    },
    date_of_joining: {
      type: Date,
      required: [true, "Date of joining is required"]
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
      maxlength: 50
    },
    // Public path of the uploaded picture, e.g. "/uploads/<uuid>.png".
    // Only the path is stored - never the image bytes.
    profile_picture: {
      type: String,
      default: null
    },
    // Owner of this employee record. Always taken from the JWT, never from
    // the request body.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    }
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

// An email can only appear once per owner. Two different users may each have
// an employee with the same email address.
employeeSchema.index({ user: 1, email: 1 }, { unique: true });

module.exports = mongoose.model("Employee", employeeSchema);
