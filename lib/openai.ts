import OpenAI from "openai";

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
  defaultHeaders: {
    "HTTP-Referer": "http://localhost:3000",
    "X-Title": "NeuroNote AI"
  }
});

export const CHAT_MODEL =
  process.env.CHAT_MODEL || "meta-llama/llama-3.2-3b-instruct";
export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "text-embedding-3-large";
export const TTS_MODEL = process.env.TTS_MODEL || "gpt-4o-mini-tts";
