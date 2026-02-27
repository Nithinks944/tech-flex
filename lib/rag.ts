import { openai, EMBEDDING_MODEL } from "@/lib/openai";
import { listDocs } from "@/lib/firestore";
import { cosineSimilarity } from "@/lib/vector";

export type RetrievedChunk = {
  sourceId: string;
  sourceName: string;
  text: string;
  paragraphStart: number;
  score: number;
};

type RawChunk = {
  sourceId: unknown;
  sourceName?: string;
  text: string;
  paragraphStart: number;
  embedding: number[];
};

export async function embedText(input: string) {
  const result = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: input,
  });
  return result.data[0].embedding;
}

export async function retrieveRelevantChunks(notebookId: string, query: string, topK = 6) {
  const queryEmbedding = await embedText(query);

  const chunks = (await listDocs<RawChunk>({
    collection: "chunks",
    wheres: [{ field: "notebookId", op: "==", value: notebookId }],
    limit: 500
  })) as RawChunk[];

  const scored: RetrievedChunk[] = chunks
    .map((chunk) => ({
      sourceId: String(chunk.sourceId),
      sourceName: chunk.sourceName || "Source",
      text: chunk.text,
      paragraphStart: chunk.paragraphStart,
      score: cosineSimilarity(queryEmbedding, chunk.embedding as number[])
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored;
}
