import mongoose, { Schema, model, models, Types } from "mongoose";

const knowledgeGapSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    coveragePercent: { type: Number, default: 0 },
    weakAreas: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    overrepresented: { type: [String], default: [] },
    recommendations: { type: [String], default: [] },
    roadmap: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const KnowledgeGap = models.KnowledgeGap || model("KnowledgeGap", knowledgeGapSchema);
export type KnowledgeGapDocument = mongoose.InferSchemaType<typeof knowledgeGapSchema>;
