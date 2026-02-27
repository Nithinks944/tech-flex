import { NextRequest } from "next/server";
import { deleteDoc, deleteDocsByWhere, getDoc, updateDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { fail, ok } from "@/utils/response";

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const { title, description } = await request.json();

  const existing = await getDoc("notebooks", params.id);
  if (!existing || existing.userId !== session.userId) return fail("Notebook not found", 404);

  const notebook = await updateDoc("notebooks", params.id, { title, description });

  if (!notebook) return fail("Notebook not found", 404);
  return ok(notebook);
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebook = await getDoc("notebooks", params.id);
  if (!notebook || notebook.userId !== session.userId) return fail("Notebook not found", 404);

  await Promise.all([
    deleteDoc("notebooks", params.id),
    deleteDocsByWhere("sources", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("chunks", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("chatMessages", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("quizAttempts", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("flashcardSets", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("mindmaps", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("knowledgeGaps", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("audioSummaries", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("progress", [{ field: "notebookId", op: "==", value: params.id }]),
    deleteDocsByWhere("notes", [{ field: "notebookId", op: "==", value: params.id }])
  ]);

  return ok({ success: true });
}
