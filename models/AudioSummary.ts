import mongoose, { Schema, model, models, Types } from "mongoose";

const audioSummarySchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    title: { type: String, required: true },
    script: { type: String, required: true },
    audioBase64: { type: String, required: true }
  },
  { timestamps: true }
);

export const AudioSummary = models.AudioSummary || model("AudioSummary", audioSummarySchema);
export type AudioSummaryDocument = mongoose.InferSchemaType<typeof audioSummarySchema>;
