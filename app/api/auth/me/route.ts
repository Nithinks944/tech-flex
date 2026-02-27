import { NextRequest } from "next/server";
import { listDocs } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { ok } from "@/utils/response";

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const users = await listDocs<{ _id: string; userId: string; name?: string; email: string }>({
    collection: "users",
    wheres: [{ field: "userId", op: "==", value: session.userId }],
    limit: 1
  });

  const user = users[0]
    ? { _id: users[0]._id, id: users[0].userId, name: users[0].name || "User", email: users[0].email }
    : { id: session.userId, name: "User", email: session.email };

  return ok(user);
}
