import { NextRequest } from "next/server";
import { createDoc, listDocs } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { CHAT_MODEL, TTS_MODEL, openai } from "@/lib/openai";
import { ok, fail } from "@/utils/response";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId, title } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  try {
    const chunks = await retrieveRelevantChunks(notebookId, "Create a podcast style two-speaker explanation", 8);

    const scriptRes = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        {
          role: "system",
          content: "Create a conversational script between Speaker A and Speaker B in podcast style from notebook context."
        },
        { role: "user", content: chunks.map((c) => c.text).join("\n\n") }
      ]
    });

    const script = scriptRes.choices[0].message.content || "";

    const speech = await openai.audio.speech.create({
      model: TTS_MODEL,
      voice: "alloy",
      input: script
    });

    const buffer = Buffer.from(await speech.arrayBuffer());
    const audioBase64 = buffer.toString("base64");

    const audio = await createDoc("audioSummaries", {
      userId: session.userId,
      notebookId,
      title: title || "Notebook Audio Overview",
      script,
      audioBase64
    });

    return ok(audio, 201);
  } catch (error: unknown) {
    console.error("Audio Summary Error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate audio summary";
    return fail(message, 500);
  }
}

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const audios = await listDocs({
    collection: "audioSummaries",
    wheres: [
      { field: "notebookId", op: "==", value: notebookId }
    ]
  });
  return ok(audios);
}
