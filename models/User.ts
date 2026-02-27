import mongoose, { Schema, models, model } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true }
  },
  { timestamps: true }
);

export const User = models.User || model("User", userSchema);
export type UserDocument = mongoose.InferSchemaType<typeof userSchema>;
