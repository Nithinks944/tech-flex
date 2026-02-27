import { NextRequest } from "next/server";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { createDoc, getDoc, listDocs, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { ok, fail } from "@/utils/response";

type GeneratedQuiz = {
  title?: string;
  questions?: Array<{
    type: string;
    difficulty: "easy" | "medium" | "hard";
    question: string;
    options?: string[];
    answer: string;
    explanation?: string;
  }>;
};

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId, mode, answers, attemptId } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  if (mode === "grade") {
    const attempt = await getDoc("quizAttempts", attemptId);
    if (!attempt) return fail("Quiz attempt not found", 404);
    if (attempt.userId !== session.userId || attempt.notebookId !== notebookId) return fail("Quiz attempt not found", 404);

    const questions = attempt.questions || [];
    let correct = 0;
    const gradedQuestions = questions.map((question: { answer: string }, index: number) => {
      const userAnswer = answers?.[index] || "";
      const isCorrect = String(userAnswer).trim().toLowerCase() === String(question.answer).trim().toLowerCase();
      if (isCorrect) correct += 1;
      return { ...question, userAnswer, isCorrect };
    });

    const scorePercent = Math.round((correct / Math.max(1, gradedQuestions.length)) * 100);
    const updated = await updateDoc("quizAttempts", attemptId, {
      questions: gradedQuestions,
      scorePercent
    });

    return ok(updated);
  }

  try {
    const chunks = await retrieveRelevantChunks(notebookId, "Generate a full quiz from notebook notes", 8);
    console.log("Chunks:", chunks);

    let context = chunks.map((c) => c.text).join("\n\n");
    console.log("Context length:", context.length);

    // TEMPORARY FIX: If RAG returns nothing, use hardcoded context to test LLM
    if (context.length === 0) {
      console.warn("RAG returned 0 chunks. Using hardcoded fallback context.");
      context = `
C structure is a user defined data type used to store heterogeneous data.
Structure is defined using struct keyword.
Dot operator is used to access members.
Nested structure means structure inside structure.
Array of structure is used to store multiple records.
`;
    }

    const completion = await openai.chat.completions.create({
      model: CHAT_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Create quiz JSON using only given context. Include MCQ, true_false, short_answer, case_based. You must return ONLY valid JSON. Do not include markdown. Do not include explanations. Return only a JSON object."
        },
        { role: "user", content: context }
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

    let parsed: GeneratedQuiz;

    try {
      parsed = JSON.parse(jsonString);
    } catch {
      console.error("Invalid JSON:", raw);
      throw new Error("Invalid JSON from model");
    }

    const attempt = await createDoc("quizAttempts", {
      userId: session.userId,
      notebookId,
      title: parsed.title || "Notebook Quiz",
      questions: parsed.questions || [],
      scorePercent: 0
    });

    return ok(attempt, 201);
  } catch (error: unknown) {
    console.error("Quiz Error:", error);
    const message = error instanceof Error ? error.message : "Failed to generate quiz";
    return fail(message, 500);
  }
}

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;
  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const history = await listDocs({
    collection: "quizAttempts",
    wheres: [
      { field: "userId", op: "==", value: session.userId },
      { field: "notebookId", op: "==", value: notebookId }
    ],
    orderByField: "createdAt",
    orderDirection: "desc"
  });

  return ok(history);
}
