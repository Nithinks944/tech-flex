import { NextRequest } from "next/server";
import { deleteDoc, deleteDocsByWhere, getDoc } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { fail, ok } from "@/utils/response";

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const source = await getDoc("sources", params.id);
  if (!source || source.userId !== session.userId) return fail("Source not found", 404);

  await Promise.all([
    deleteDoc("sources", params.id),
    deleteDocsByWhere("chunks", [{ field: "sourceId", op: "==", value: params.id }])
  ]);

  return ok({ success: true });
}
