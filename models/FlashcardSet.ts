import mongoose, { Schema, model, models, Types } from "mongoose";

const flashcardSchema = new Schema(
  {
    front: { type: String, required: true },
    back: { type: String, required: true },
    difficulty: { type: String, required: true },
    topic: { type: String, required: true },
    mastered: { type: Boolean, default: false },
    intervalDays: { type: Number, default: 1 },
    nextReviewAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const flashcardSetSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    title: { type: String, required: true },
    cards: { type: [flashcardSchema], default: [] }
  },
  { timestamps: true }
);

export const FlashcardSet = models.FlashcardSet || model("FlashcardSet", flashcardSetSchema);
export type FlashcardSetDocument = mongoose.InferSchemaType<typeof flashcardSetSchema>;
