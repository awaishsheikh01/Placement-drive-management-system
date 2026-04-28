const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    // Enrollment Number for login
    enrollmentNo: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },

    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    branch: { type: String, required: true },
    year: { type: String, required: true },
    cgpa: { type: String },

    // skills: [{ type: String }],

    resumePath: { type: String },

    // Student Login Password (hashed)
    passwordHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Student", studentSchema);
