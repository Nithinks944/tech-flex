import mongoose, { Schema, model, models, Types } from "mongoose";

const citationSchema = new Schema(
  {
    sourceId: { type: Types.ObjectId, ref: "Source", required: true },
    sourceName: { type: String, required: true },
    paragraph: { type: Number, required: true }
  },
  { _id: false }
);

const chatMessageSchema = new Schema(
  {
    userId: { type: Types.ObjectId, required: true, ref: "User", index: true },
    notebookId: { type: Types.ObjectId, required: true, ref: "Notebook", index: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    citations: { type: [citationSchema], default: [] },
    contextChunks: { type: [String], default: [] }
  },
  { timestamps: true }
);

export const ChatMessage = models.ChatMessage || model("ChatMessage", chatMessageSchema);
export type ChatMessageDocument = mongoose.InferSchemaType<typeof chatMessageSchema>;
