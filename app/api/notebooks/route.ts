import { NextRequest } from "next/server";
import { createDoc, listDocs } from "@/lib/firestore";
import { requireSession } from "@/lib/guard";
import { ok, fail } from "@/utils/response";

export async function GET(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  try {
    const notebooks = await listDocs({
      collection: "notebooks",
      wheres: [{ field: "userId", op: "==", value: session.userId }],
      orderByField: "updatedAt",
      orderDirection: "desc"
    });

    return ok(notebooks);
  } catch (err) {
    console.error("Notebooks GET error:", err);
    const message = err instanceof Error ? err.message : "Failed to read notebooks";
    if (message.includes("SERVICE_DISABLED") || message.includes("Cloud Firestore API has not been used")) {
      return fail("Cloud Firestore is not enabled for this Firebase project. Enable Firestore API and create a Firestore database.", 503);
    }
    return fail("Failed to load notebooks", 500);
  }
}

export async function POST(request: NextRequest) {
  const { error, session } = await requireSession(request);
  if (error || !session) return error;

  const body = await request.json();
  if (!body?.title) return fail("Notebook title is required", 400);

  try {
    const notebook = await createDoc("notebooks", {
      userId: session.userId,
      title: body.title,
      description: body.description || ""
    });

    return ok(notebook, 201);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create notebook";
    if (message.includes("SERVICE_DISABLED") || message.includes("Cloud Firestore API has not been used")) {
      return fail("Cloud Firestore is not enabled for this Firebase project. Enable Firestore API and create a Firestore database.", 503);
    }
    return fail("Failed to create notebook", 500);
  }
}
