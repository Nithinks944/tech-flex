import { NextRequest, NextResponse } from "next/server";
import { verifyFirebaseIdToken } from "@/lib/firebaseAuth";
import { fail } from "@/utils/response";

export async function POST(request: NextRequest) {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
        return fail("Unauthorized", 401);
    }

    const token = authHeader.split("Bearer ")[1];

    try {
        const decodedToken = await verifyFirebaseIdToken(token);
        const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days

        const response = NextResponse.json({ status: "success", uid: decodedToken.uid });

        response.cookies.set("nn_session", token, {
            maxAge: expiresIn,
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            path: "/",
            sameSite: "lax",
        });

        return response;
    } catch {
        return fail("Invalid token", 401);
    }
}
