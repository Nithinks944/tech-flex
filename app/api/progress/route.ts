import { NextRequest } from "next/server";
import { createDoc, listDocs, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { ok, fail } from "@/utils/response";

type SourceItem = {
  tokenCount?: number;
  name: string;
  knowledgeCoverage?: number;
};

type QuizItem = {
  scorePercent?: number;
  createdAt: string | Date;
};

type FlashcardItem = {
  mastered?: boolean;
};

type FlashcardSetItem = {
  cards?: FlashcardItem[];
};

type GapItem = {
  coveragePercent?: number;
};

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const [sources, quizzes, flashcardSets, gap] = (await Promise.all([
    listDocs({
      collection: "sources",
      wheres: [
        { field: "userId", op: "==", value: session.userId },
        { field: "notebookId", op: "==", value: notebookId },
        { field: "status", op: "==", value: "ready" }
      ]
    }),
    listDocs({
      collection: "quizAttempts",
      wheres: [
        { field: "userId", op: "==", value: session.userId },
        { field: "notebookId", op: "==", value: notebookId }
      ]
    }),
    listDocs({
      collection: "flashcardSets",
      wheres: [
        { field: "userId", op: "==", value: session.userId },
        { field: "notebookId", op: "==", value: notebookId }
      ]
    }),
    listDocs({
      collection: "knowledgeGaps",
      wheres: [
        { field: "userId", op: "==", value: session.userId },
        { field: "notebookId", op: "==", value: notebookId }
      ],
      limit: 1
    })
  ]) as unknown) as [SourceItem[], QuizItem[], FlashcardSetItem[], GapItem[]];

  const totalTokens = sources.reduce((sum, s) => sum + (s.tokenCount || 0), 0);
  const quizAverage = quizzes.length
    ? Math.round(quizzes.reduce((sum, q) => sum + (q.scorePercent || 0), 0) / quizzes.length)
    : 0;

  const flashcardsMastered = flashcardSets.reduce((sum, set) => {
    return sum + (set.cards || []).filter((card) => card.mastered).length;
  }, 0);

  const estimatedStudyMinutes = Math.ceil(totalTokens / 120) + quizzes.length * 8;

  const topicCoverage = sources.slice(0, 5).map((source, idx) => ({
    topic: source.name,
    percent: Math.max(5, Math.floor((source.knowledgeCoverage || 0) / Math.max(1, sources.length)) + idx)
  }));

  const improvementTrend = quizzes
    .slice()
    .sort((a, b) => Number(new Date(a.createdAt)) - Number(new Date(b.createdAt)))
    .map((quiz) => quiz.scorePercent || 0);

  const dashboard = {
    userId: session.userId,
    notebookId,
    totalSources: sources.length,
    totalTokens,
    quizAverage,
    flashcardsMastered,
    knowledgeGapPercent: gap[0]?.coveragePercent ? 100 - gap[0].coveragePercent : 0,
    estimatedStudyMinutes,
    improvementTrend,
    topicCoverage
  };

  const existing = await listDocs<{ _id: string }>({
    collection: "progress",
    wheres: [
      { field: "userId", op: "==", value: session.userId },
      { field: "notebookId", op: "==", value: notebookId }
    ],
    limit: 1
  });

  const saved = existing[0]
    ? await updateDoc("progress", existing[0]._id, dashboard)
    : await createDoc("progress", dashboard);

  return ok(saved);
}
