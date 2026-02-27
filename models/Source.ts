import mongoose, { Schema, model, models, Types } from "mongoose";

const sourceSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    wordCount: { type: Number, default: 0 },
    tokenCount: { type: Number, default: 0 },
    knowledgeCoverage: { type: Number, default: 0 },
    status: { type: String, enum: ["processing", "ready", "failed"], default: "processing" },
    error: { type: String }
  },
  { timestamps: true }
);

export const Source = models.Source || model("Source", sourceSchema);
export type SourceDocument = mongoose.InferSchemaType<typeof sourceSchema>;
