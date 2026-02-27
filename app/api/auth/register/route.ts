import { NextRequest } from "next/server";
import { firebaseSignUp, setFirebaseDisplayName } from "@/lib/firebaseAuth";
import { createDoc, listDocs } from "@/lib/firestore";
import { fail, ok } from "@/utils/response";

export async function POST(request: NextRequest) {
  const { name, email, password } = await request.json();

  if (!name || !email || !password) {
    return fail("Missing required fields", 400);
  }

  const existing = await listDocs<{ _id: string }>({
    collection: "users",
    wheres: [{ field: "email", op: "==", value: email }],
    limit: 1
  });
  if (existing.length) return fail("Email already in use", 409);

  try {
    const signup = await firebaseSignUp(email, password);
    if (signup.idToken) {
      await setFirebaseDisplayName(signup.idToken, name);
    }

    await createDoc("users", {
      userId: signup.localId,
      name,
      email
    });

    return ok({ id: signup.localId, name, email }, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Registration failed", 400);
  }
}
