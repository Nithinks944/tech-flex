import mongoose, { Schema, model, models, Types } from "mongoose";

const sourceChunkSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    sourceId: { type: Types.ObjectId, required: true, ref: "Source", index: true },
    chunkIndex: { type: Number, required: true },
    paragraphStart: { type: Number, required: true },
    text: { type: String, required: true },
    tokenCount: { type: Number, required: true },
    embedding: { type: [Number], required: true }
  },
  { timestamps: true }
);

sourceChunkSchema.index({ notebookId: 1, sourceId: 1, chunkIndex: 1 }, { unique: true });

export const SourceChunk = models.SourceChunk || model("SourceChunk", sourceChunkSchema);
export type SourceChunkDocument = mongoose.InferSchemaType<typeof sourceChunkSchema>;
