import mongoose, { Schema, model, models, Types } from "mongoose";

const progressSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    totalSources: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    quizAverage: { type: Number, default: 0 },
    flashcardsMastered: { type: Number, default: 0 },
    knowledgeGapPercent: { type: Number, default: 0 },
    estimatedStudyMinutes: { type: Number, default: 0 },
    improvementTrend: { type: [Number], default: [] },
    topicCoverage: {
      type: [
        {
          topic: String,
          percent: Number
        }
      ],
      default: []
    }
  },
  { timestamps: true }
);

export const Progress = models.Progress || model("Progress", progressSchema);
export type ProgressDocument = mongoose.InferSchemaType<typeof progressSchema>;
