import { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { fail } from "@/utils/response";

export async function requireSession(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return { error: fail("Unauthorized", 401), session: null };
  }
  return { error: null, session };
}
