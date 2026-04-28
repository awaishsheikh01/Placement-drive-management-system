const mongoose = require("mongoose");

const CompanySchema = new mongoose.Schema(
  {
    // Basic Company Information
    companyName: {
      type: String,
      required: true,
      trim: true,
    },

    companyEmail: {
      type: String,
      required: true,
      trim: true,
    },

    passwordHash: {
      type: String, // for company login
      default: null,
    },

    jobRole: {
      type: String,
      required: true,
      trim: true,
    },

    package: {
      type: String,
      default: "",
    },

    eligibleBranches: {
      type: [String],
      default: [],
    },

    driveDate: {
      type: Date,
      required: true,
    },

    isApproved: {
      type: Boolean,
      default: false,
    },

    applicantCount: {
      type: Number,
      default: 0,
    },

    // OPTIONAL: add contact person (if needed in future)
    contactPerson: {
      type: String,
      default: "",
    },

    contactPhone: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  },
);

module.exports = mongoose.model("Company", CompanySchema);
