import { firebaseAdminAuth } from "@/firebase/admin";

const FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY;

if (!FIREBASE_WEB_API_KEY) {
  console.warn("FIREBASE_WEB_API_KEY is missing. Auth login/register endpoints will fail until set.");
}

async function callIdentityToolkit(path: string, payload: Record<string, unknown>) {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  if (!apiKey) {
    throw new Error("Missing FIREBASE_WEB_API_KEY");
  }

  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/${path}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok) {
    const message = data?.error?.message || "Firebase Auth request failed";
    throw new Error(message);
  }

  return data;
}

export async function firebaseSignUp(email: string, password: string) {
  return callIdentityToolkit("accounts:signUp", {
    email,
    password,
    returnSecureToken: true
  });
}

export async function firebaseSignIn(email: string, password: string) {
  return callIdentityToolkit("accounts:signInWithPassword", {
    email,
    password,
    returnSecureToken: true
  });
}

export async function setFirebaseDisplayName(idToken: string, displayName: string) {
  return callIdentityToolkit("accounts:update", {
    idToken,
    displayName,
    returnSecureToken: true
  });
}

export async function verifyFirebaseIdToken(idToken: string) {
  return firebaseAdminAuth.verifyIdToken(idToken);
}
