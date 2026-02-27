import { NextRequest } from "next/server";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { createDoc, listDocs, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { ok, fail } from "@/utils/response";

type GapAnalysisJson = {
  coveragePercent?: number;
  weakAreas?: string[];
  missingConcepts?: string[];
  overrepresented?: string[];
  recommendations?: string[];
  roadmap?: string[];
};

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  try {
    const chunks = await retrieveRelevantChunks(notebookId, "Find knowledge gaps and missing concepts", 10);
    const completion = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Analyze concept coverage and return {coveragePercent,weakAreas,missingConcepts,overrepresented,recommendations,roadmap}. You must return ONLY valid JSON. Do not include markdown. Do not include explanations. Return only a JSON object."
        },
        { role: "user", content: chunks.map((c) => c.text).join("\n\n") }
      ]
    });

    const raw = completion.choices[0]?.message?.content;

    if (!raw) {
      throw new Error("No response from model");
    }

    const cleaned = raw.replace(/```json/gi, "").replace(/```/g, "").trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");

    if (firstBrace === -1 || lastBrace === -1) {
      console.error("Model returned:", raw);
      throw new Error("Model did not return valid JSON");
    }

    const jsonString = cleaned.substring(firstBrace, lastBrace + 1);

    let parsed: GapAnalysisJson;

    try {
      parsed = JSON.parse(jsonString);
    } catch {
      console.error("Invalid JSON:", raw);
      throw new Error("Invalid JSON from model");
    }

    const existing = await listDocs<{ _id: string }>({
      collection: "knowledgeGaps",
      wheres: [
        { field: "userId", op: "==", value: session.userId },
        { field: "notebookId", op: "==", value: notebookId }
      ],
      limit: 1
    });

    const result = existing[0]
      ? await updateDoc("knowledgeGaps", existing[0]._id, { ...parsed })
      : await createDoc("knowledgeGaps", { ...parsed, userId: session.userId, notebookId });

    return ok(result);
  } catch (error: unknown) {
    console.error("Gap Analysis Error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate gap analysis";
    return fail(message, 500);
  }
}

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const result = await listDocs({
    collection: "knowledgeGaps",
    wheres: [
      { field: "userId", op: "==", value: session.userId },
      { field: "notebookId", op: "==", value: notebookId }
    ],
    limit: 1
  });

  return ok(result[0] || null);
}
