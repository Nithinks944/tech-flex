import { NextRequest } from "next/server";
import { listDocs } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { ok, fail } from "@/utils/response";

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const notebookId = request.nextUrl.searchParams.get("notebookId");
  if (!notebookId) return fail("Missing notebookId", 400);

  const messages = await listDocs({
    collection: "chatMessages",
    wheres: [
      { field: "notebookId", op: "==", value: notebookId }
    ]
  });

  return ok(messages);
}
