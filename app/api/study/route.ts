import { NextRequest } from "next/server";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { ok, fail } from "@/utils/response";

type StudyJson = {
  summary?: string;
  studyGuide?: string;
  faq?: string[];
  timeline?: string[];
  keyTopics?: string[];
  debateMode?: { pro?: string; con?: string };
  researchGaps?: string[];
};

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  const chunks = await retrieveRelevantChunks(notebookId, "Create complete study toolkit", 10);
  const context = chunks.map((c) => c.text).join("\n\n");

  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Generate study toolkit JSON with keys: summary, studyGuide, faq, timeline, keyTopics, debateMode:{pro,con}, researchGaps. Use only provided context."
      },
      { role: "user", content: context }
    ]
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content || "{}") as StudyJson;
  return ok(parsed);
}
