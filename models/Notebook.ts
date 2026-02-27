import mongoose, { Schema, models, model, Types } from "mongoose";

const notebookSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    title: { type: String, required: true },
    description: { type: String, default: "" }
  },
  { timestamps: true }
);

export const Notebook = models.Notebook || model("Notebook", notebookSchema);
export type NotebookDocument = mongoose.InferSchemaType<typeof notebookSchema>;
