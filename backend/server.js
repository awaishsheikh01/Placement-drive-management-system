const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const Quiz = require("./models/Quiz");
const QuizResult = require("./models/QuizResult");

const Student = require("./models/Student");
const Company = require("./models/Company");

// --- Simple Admin Config ---
const ADMIN_EMAIL = "admin@pdms.com";
// const ADMIN_PASSWORD = "Pdms@2025!Admin";
const ADMIN_PASSWORD = "Admin";
const JWT_SECRET = "pdms_super_secret_key";

const app = express();
const PORT = 5000;

// ---------- Middleware ----------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// ---------- Multer setup ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  },
});
const upload = multer({ storage });

// ---------- MongoDB ----------
mongoose
  .connect("mongodb://127.0.0.1:27017/pdms")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

// ---------- Basic route ----------
app.get("/", (req, res) => {
  res.send("PDMS API is running");
});

// ---------- Admin Login ----------
app.post("/api/admin/login", (req, res) => {
  const { email, password } = req.body;

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: "Invalid admin credentials" });
  }

  const token = jwt.sign({ role: "admin", email: ADMIN_EMAIL }, JWT_SECRET, {
    expiresIn: "2h",
  });

  res.json({ message: "Login successful", token });
});

// ================= COMPANY LOGIN SYSTEM =================

// COMPANY LOGIN
app.post("/api/company/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const company = await Company.findOne({ companyEmail: email });
    if (!company) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    if (!company.passwordHash) {
      return res.status(400).json({ message: "Company has no password set" });
    }

    const isMatch = await bcrypt.compare(password, company.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        companyEmail: company.companyEmail,
        companyId: company._id.toString(), // also store id
      },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    res.json({ token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Company Auth Middleware
function requireCompanyAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.substring(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Missing token" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    // we stored both in the token
    req.companyEmail = decoded.companyEmail;
    req.companyId = decoded.companyId;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Get company profile
app.get("/api/company/me", requireCompanyAuth, async (req, res) => {
  try {
    const company = await Company.findOne({
      companyEmail: req.companyEmail,
    }).select("-passwordHash");

    res.json(company);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Get drives of logged-in company
app.get("/api/company/my-drives", requireCompanyAuth, async (req, res) => {
  try {
    const drives = await Company.find({ companyEmail: req.companyEmail }) // all drives of this company
      .sort({ driveDate: 1 });

    res.json(drives);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- Student Routes ----------

// Create student (registration)
// Create student (registration)
app.post("/api/students", upload.single("resume"), async (req, res) => {
  try {
    const {
      name,
      enrollmentNo,
      email,
      phone,
      branch,
      year,
      cgpa,
      password, // <-- student password comes from frontend
    } = req.body;

    if (!password) {
      return res.status(400).json({ message: "Password is required" });
    }

    // Convert skills (checkbox)
    let { skills } = req.body;
    if (!skills) skills = [];
    if (!Array.isArray(skills)) skills = [skills];

    const resumePath = req.file ? req.file.path : null;

    // Hash student password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create student in DB
    const student = new Student({
      name,
      enrollmentNo,
      email,
      phone,
      branch,
      year,
      cgpa,
      skills,
      resumePath,
      passwordHash, // <-- IMPORTANT
    });

    await student.save();

    res.status(201).json({
      message: "Student saved successfully",
      student,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
});

// ---------- STUDENT LOGIN ----------
app.post("/api/student/login", async (req, res) => {
  try {
    const { enrollmentNo, password } = req.body;

    const student = await Student.findOne({ enrollmentNo });
    if (!student) {
      return res
        .status(400)
        .json({ message: "Invalid enrollment number or password" });
    }

    const isMatch = await bcrypt.compare(password, student.passwordHash);
    if (!isMatch) {
      return res
        .status(400)
        .json({ message: "Invalid enrollment number or password" });
    }

    const token = jwt.sign(
      { studentId: student._id.toString(), enrollmentNo: student.enrollmentNo },
      JWT_SECRET,
      { expiresIn: "7d" },
    );

    // 🔹 SEND TOKEN + BASIC STUDENT INFO
    res.json({
      token,
      student: {
        name: student.name,
        email: student.email,
        enrollmentNo: student.enrollmentNo,
      },
    });
  } catch (err) {
    console.error("Student login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ========= Student Auth + Profile (for quiz auto-fill) =========
function studentAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "No student token provided" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.studentId = decoded.studentId;
    req.enrollmentNo = decoded.enrollmentNo;
    next();
  } catch (err) {
    console.error("Student JWT error:", err);
    return res
      .status(401)
      .json({ message: "Invalid or expired student token" });
  }
}

app.get("/api/student/me", studentAuth, async (req, res) => {
  try {
    const student = await Student.findById(req.studentId).select(
      "name email enrollmentNo",
    );

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.json(student);
  } catch (err) {
    console.error("Student /me error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ---------- Admin Auth Middleware ----------
function adminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    console.error("JWT error:", err);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// ---------- Admin Student APIs ----------

// Get all students (admin)
app.get("/api/students", adminAuth, async (req, res) => {
  try {
    const students = await Student.find().sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Delete student (admin)
app.delete("/api/students/:id", adminAuth, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (student.resumePath) {
      const filePath = path.join(__dirname, student.resumePath);
      fs.unlink(filePath, (err) => {
        if (err) console.error("Error deleting resume file:", err.message);
        else console.log("Deleted resume file:", filePath);
      });
    }

    await Student.findByIdAndDelete(req.params.id);
    res.json({ message: "Student and resume deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Create company / placement drive
app.post("/api/companies", async (req, res) => {
  try {
    const { companyName, companyEmail, jobRole, driveDate } = req.body;

    // ✅ Manual duplicate check (same company + role + date)
    if (companyName && jobRole && driveDate) {
      const existing = await Company.findOne({
        companyName: companyName.trim(),
        jobRole: jobRole.trim(),
        driveDate: new Date(driveDate),
      });

      if (existing) {
        return res.status(409).json({
          message: "This company drive already exists!",
        });
      }
    }

    // ----- Create company normally -----
    const { password } = req.body;

    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    const company = new Company({
      ...req.body,
      passwordHash,
    });
    await company.save();

    res.status(201).json({
      message: "Company saved successfully",
      company,
    });
  } catch (err) {
    console.error("Error creating company:", err);

    // ✅ DUPLICATE KEY ERROR from MongoDB unique index
    // (e.g. from a compound unique index in Company.js)
    if (err.code === 11000) {
      return res.status(409).json({
        message: "This company drive already exists!",
      });
    }

    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Get all companies (admin)
app.get("/api/companies", adminAuth, async (req, res) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 });
    res.json(companies);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Toggle approval status (admin)
app.patch("/api/companies/:id/toggle-approval", adminAuth, async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }
    company.isApproved = !company.isApproved;
    await company.save();
    res.json({ message: "Company updated", company });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Delete company (admin)
app.delete("/api/companies/:id", adminAuth, async (req, res) => {
  try {
    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) {
      return res.status(404).json({ message: "Company not found" });
    }
    res.json({ message: "Company deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ---------- COMPANY QUIZ ROUTES ----------

// Create quiz for a drive (company)
app.post("/api/company/quizzes", requireCompanyAuth, async (req, res) => {
  try {
    const { driveId, title, durationMinutes, questions } = req.body;

    if (!driveId || !Array.isArray(questions) || !questions.length) {
      return res
        .status(400)
        .json({ message: "Drive and at least one question required" });
    }

    const quiz = new Quiz({
      companyId: req.companyId,
      driveId,
      title: title || "Online Quiz",
      durationMinutes: durationMinutes || 10,
      questions,
    });

    await quiz.save();
    res.status(201).json({ message: "Quiz created", quiz });
  } catch (err) {
    console.error("Error creating quiz:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Public: get quiz for a drive (students)
app.get("/api/public/quizzes/by-drive/:driveId", async (req, res) => {
  try {
    const quiz = await Quiz.findOne({ driveId: req.params.driveId });
    if (!quiz)
      return res.status(404).json({ message: "No quiz found for this drive" });
    res.json(quiz);
  } catch (err) {
    console.error("Error loading quiz:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// Public: submit quiz answers
app.post("/api/public/quizzes/:quizId/submit", async (req, res) => {
  try {
    const { answers, studentName, studentEmail, score } = req.body;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "Answers array required" });
    }

    // For demo, trust score from frontend; you could recompute here using quiz.questions
    // const result = new QuizResult({
    //   quizId: req.params.quizId,
    //   answers,
    //   studentName,
    //   studentEmail,
    //   score,
    // });

    const status = score >= 7 ? "Qualified" : "Rejected";

    const result = new QuizResult({
      quizId,
      studentName,
      studentEmail,
      answers,
      score,
      status,
    });

    await result.save();
    res.status(201).json({ message: "Result saved", result });
  } catch (err) {
    console.error("Error saving quiz result:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// ---------- Public Placement Drives (no auth) ----------
app.get("/api/public/placement-drives", async (req, res) => {
  try {
    const companies = await Company.find({ isApproved: true }).sort({
      driveDate: 1,
    });
    res.json(companies);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.get("/api/quiz-results", async (req, res) => {
  try {
    const results = await QuizResult.find().sort({ createdAt: -1 });

    res.json(results);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching results",
    });
  }
});
app.get("/api/quiz-results/:quizId", async (req, res) => {
  try {
    const results = await QuizResult.find({
      quizId: req.params.quizId,
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({
      message: "Error",
    });
  }
});
// ---------- Start server ----------
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
