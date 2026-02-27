import { NextRequest, NextResponse } from "next/server";
import { firebaseSignIn } from "@/lib/firebaseAuth";
import { listDocs } from "@/lib/firestore";
import { fail } from "@/utils/response";

export async function POST(request: NextRequest) {
  const { email, password } = await request.json();
  if (!email || !password) return fail("Missing email or password", 400);

  try {
    const login = await firebaseSignIn(email, password);

    const users = await listDocs<{ name?: string; email: string }>({
      collection: "users",
      wheres: [{ field: "email", op: "==", value: email }],
      limit: 1
    });

    const response = NextResponse.json({
      id: login.localId,
      name: users[0]?.name || "User",
      email
    });

    response.cookies.set("nn_session", login.idToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: Number(login.expiresIn || 3600),
      path: "/"
    });

    return response;
  } catch {
    return fail("Invalid credentials", 401);
  }
}
