import { NextRequest } from "next/server";
import { createDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { rateLimit } from "@/lib/rateLimit";
import { retrieveRelevantChunks } from "@/lib/rag";
import { fail } from "@/utils/response";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const limiter = rateLimit(`chat:${session.userId}`, 20, 60_000);
  if (!limiter.allowed) return fail("Rate limit exceeded", 429);

  const { notebookId, message } = await request.json();

  if (!notebookId || !message) return fail("Missing notebookId or message", 400);

  const chunks = await retrieveRelevantChunks(notebookId, message, 6);

  const citations = chunks.map((chunk) => ({
    sourceId: String(chunk.sourceId),
    sourceName: chunk.sourceName,
    paragraph: chunk.paragraphStart
  }));

  const context = chunks.map((chunk, i) => `[Chunk ${i + 1}] ${chunk.text}`).join("\n\n");

  await createDoc("chatMessages", {
    userId: session.userId,
    notebookId,
    role: "user",
    content: message
  });

  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are ScholarAI. Answer only from provided context. If not present, reply: Not found in uploaded notes."
      },
      {
        role: "user",
        content: `Notes:\n${context}\n\nQuestion:\n${message}`
      }
    ]
  });

  const finalText = completion.choices[0]?.message?.content || "Not found in uploaded notes.";

  await createDoc("chatMessages", {
    userId: session.userId,
    notebookId,
    role: "assistant",
    content: finalText,
    citations,
    contextChunks: chunks.map((c) => c.text)
  });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(finalText));
      controller.close();
    }
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked"
    }
  });
}
