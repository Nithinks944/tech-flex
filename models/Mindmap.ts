import mongoose, { Schema, model, models, Types } from "mongoose";

const mindmapSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    title: { type: String, required: true },
    data: { type: Schema.Types.Mixed, required: true }
  },
  { timestamps: true }
);

export const Mindmap = models.Mindmap || model("Mindmap", mindmapSchema);
export type MindmapDocument = mongoose.InferSchemaType<typeof mindmapSchema>;
