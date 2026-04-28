const mongoose = require("mongoose");

const QuizResultSchema = new mongoose.Schema(
  {
    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    studentName: { type: String },
    studentEmail: { type: String },
    answers: { type: [Number], default: [] }, // selected option indices
    score: { type: Number, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("QuizResult", QuizResultSchema);
