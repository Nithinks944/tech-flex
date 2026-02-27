import { estimateTokens, splitIntoChunks } from "@/lib/chunking";
import { embedText } from "@/lib/rag";
import { createDoc, deleteDocsByWhere, updateDoc } from "@/lib/firestore";
import { estimateKnowledgeCoverage } from "@/utils/coverage";

export async function processSourceText(params: {
  sourceId: string;
  userId: string;
  notebookId: string;
  sourceName?: string;
  text: string;
}) {
  const { sourceId, userId, notebookId, text } = params;

  if (!text.trim()) {
    throw new Error("No readable text found in this file. Try a text-based PDF/TXT/DOCX.");
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const tokenCount = estimateTokens(text);
  const coverage = estimateKnowledgeCoverage(text);

  const chunks = splitIntoChunks(text, 800, 1000);

  await deleteDocsByWhere("chunks", [{ field: "sourceId", op: "==", value: sourceId }]);

  const sourceName = params.sourceName || "Source";

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    const embedding = await embedText(chunk);
    await createDoc("chunks", {
      userId,
      notebookId,
      sourceId,
      sourceName,
      chunkIndex: i,
      paragraphStart: i * 4 + 1,
      text: chunk,
      tokenCount: estimateTokens(chunk),
      embedding
    });
  }

  await updateDoc("sources", sourceId, {
    wordCount,
    tokenCount,
    knowledgeCoverage: coverage,
    status: "ready"
  });
}
