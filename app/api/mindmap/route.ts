import { NextRequest } from "next/server";
import { CHAT_MODEL, openai } from "@/lib/openai";
import { createDoc, listDocs } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { retrieveRelevantChunks } from "@/lib/rag";
import { ok, fail } from "@/utils/response";

type MindmapJson = {
  title?: string;
  root: {
    id: string;
    label: string;
    children?: MindmapJson["root"][];
  };
};

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { notebookId } = await request.json();
  if (!notebookId) return fail("Missing notebookId", 400);

  const chunks = await retrieveRelevantChunks(notebookId, "Generate a hierarchical mind map", 10);

  const completion = await openai.chat.completions.create({
    model: CHAT_MODEL,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "Generate mind map JSON with root and nodes. Format: {title,root:{id,label,children:[{id,label,children:[]}]}} using only context."
      },
      { role: "user", content: chunks.map((c) => c.text).join("\n\n") }
    ]
  });

  const data = JSON.parse(completion.choices[0]?.message?.content || "{}") as MindmapJson;

  const mindmap = await createDoc("mindmaps", {
    userId: session.userId,
    notebookId,
    title: data.title || "Notebook Mindmap",
    data
  });

  return ok(mindmap, 201);
}

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const mindmaps = await listDocs({
    collection: "mindmaps",
    wheres: [
      { field: "userId", op: "==", value: session.userId },
      { field: "notebookId", op: "==", value: notebookId }
    ],
    orderByField: "createdAt",
    orderDirection: "desc"
  });

  return ok(mindmaps);
}
