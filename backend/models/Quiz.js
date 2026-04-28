const mongoose = require("mongoose");

const QuestionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: { type: [String], required: true },  // 4 options
  correctIndex: { type: Number, required: true } // 0-3
});

const QuizSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    driveId: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    title: { type: String, default: "Online Quiz" },
    durationMinutes: { type: Number, default: 10 },
    questions: { type: [QuestionSchema], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Quiz", QuizSchema);
