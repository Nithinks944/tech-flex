import mongoose, { Schema, model, models, Types } from "mongoose";

const questionSchema = new Schema(
  {
    type: { type: String, required: true },
    difficulty: { type: String, required: true },
    question: { type: String, required: true },
    options: { type: [String], default: [] },
    answer: { type: String, required: true },
    explanation: { type: String, default: "" },
    userAnswer: { type: String, default: "" },
    isCorrect: { type: Boolean, default: false }
  },
  { _id: false }
);

const quizAttemptSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    title: { type: String, required: true },
    questions: { type: [questionSchema], default: [] },
    scorePercent: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const QuizAttempt = models.QuizAttempt || model("QuizAttempt", quizAttemptSchema);
export type QuizAttemptDocument = mongoose.InferSchemaType<typeof quizAttemptSchema>;
