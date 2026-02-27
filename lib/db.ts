import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";

declare global {
  // eslint-disable-next-line no-var
  var _mongoose: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined;
}

const cached = global._mongoose || { conn: null, promise: null };

if (!global._mongoose) {
  global._mongoose = cached;
}

export async function connectDB() {
  const mongodbUri =
    process.env.MONGODB_URI?.trim() ||
    process.env.MONGO_URI?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    readMongoUriFromEnvFile();

  if (!mongodbUri) {
    throw new Error("Missing MongoDB URI. Set MONGODB_URI in .env.local and restart the dev server.");
  }

  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(mongodbUri, {
      dbName: process.env.MONGODB_DB || "neuronote_ai"
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

function readMongoUriFromEnvFile() {
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    if (!fs.existsSync(envPath)) return "";

    const envText = fs.readFileSync(envPath, "utf8");
    const match = envText.match(/^MONGODB_URI\s*=\s*(.+)$/m);
    return match?.[1]?.trim() || "";
  } catch {
    return "";
  }
}
