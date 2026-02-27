import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebaseAuth";

export type SessionPayload = {
  userId: string;
  email: string;
};

export async function getSessionFromCookie() {
  const token = cookies().get("nn_session")?.value;
  if (!token) return null;
  try {
    const decoded = await verifyFirebaseIdToken(token);
    return {
      userId: decoded.uid,
      email: decoded.email || ""
    };
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(request: NextRequest) {
  const cookieToken = request.cookies.get("nn_session")?.value;
  const bearerToken = request.headers.get("authorization")?.replace("Bearer ", "");
  const primaryToken = bearerToken || cookieToken;
  const secondaryToken = bearerToken && cookieToken ? cookieToken : undefined;

  if (!primaryToken) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("No auth token found on request (missing nn_session cookie and Authorization header)");
    }
    return null;
  }

  try {
    const decoded = await verifyFirebaseIdToken(primaryToken);
    return {
      userId: decoded.uid,
      email: decoded.email || ""
    };
  } catch (error) {
    if (secondaryToken) {
      try {
        const fallbackDecoded = await verifyFirebaseIdToken(secondaryToken);
        return {
          userId: fallbackDecoded.uid,
          email: fallbackDecoded.email || ""
        };
      } catch {
      }
    }

    if (process.env.NODE_ENV !== "production") {
      const message = error instanceof Error ? error.message : "Unknown token verification error";
      console.warn(`Failed to verify Firebase ID token for request session: ${message}`);
    }
    return null;
  }
}
