import { NextRequest } from "next/server";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { createDoc, getDoc, listDocs, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { ok, fail } from "@/utils/response";

type GeneratedFlashcards = {
  title?: string;
  cards?: Array<{
    front: string;
    back: string;
    difficulty: "easy" | "medium" | "hard";
    topic: string;
    mastered?: boolean;
    intervalDays?: number;
    nextReviewAt?: string;
  }>;
};

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  const chunks = await retrieveRelevantChunks(notebookId, "Generate flashcards from this notebook", 8);
  const context = chunks.map((c) => c.text).join("\n\n");

  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Generate flashcards JSON from context only. Output {title,cards:[{front,back,difficulty,topic,mastered,intervalDays,nextReviewAt}]}"
      },
      { role: "user", content: context }
    ]
  });

  const parsed = JSON.parse(completion.choices[0]?.message?.content || "{}") as GeneratedFlashcards;

  const flashcardSet = await createDoc("flashcardSets", {
    userId: session.userId,
    notebookId,
    title: parsed.title || "Generated Flashcards",
    cards: parsed.cards || []
  });

  return ok(flashcardSet, 201);
}

export async function PATCH(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { setId, index, mastered } = await request.json();

  const set = await getDoc("flashcardSets", setId);
  if (!set || set.userId !== session.userId) return fail("Flashcard set not found", 404);

  const cards = set.cards || [];
  const card = cards[index];
  if (!card) return fail("Card not found", 404);

  const updatedCard = {
    ...card,
    mastered: Boolean(mastered),
    intervalDays: Boolean(mastered) ? Math.min(30, (card.intervalDays || 1) * 2) : 1
  };
  updatedCard.nextReviewAt = new Date(Date.now() + updatedCard.intervalDays * 24 * 60 * 60 * 1000).toISOString();

  cards[index] = updatedCard;
  const updated = await updateDoc("flashcardSets", setId, { cards });
  return ok(updated);
}

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const sets = await listDocs({
    collection: "flashcardSets",
    wheres: [
      { field: "userId", op: "==", value: session.userId },
      { field: "notebookId", op: "==", value: notebookId }
    ],
    orderByField: "createdAt",
    orderDirection: "desc"
  });

  return ok(sets);
}
