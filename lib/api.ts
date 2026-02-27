export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  if (typeof window === "undefined") {
    throw new Error("API helper can only run in the browser");
  }

  const { auth } = await import("@/lib/firebase");
  const user = auth.currentUser;
  if (!user) {
    throw new Error("Not authenticated");
  }

  const token = await user.getIdToken();
  if (!token || !token.startsWith("eyJ")) {
    throw new Error("Invalid Firebase ID token");
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options?.headers || {})
    },
    credentials: "include"
  });

  if (!res.ok) {
    const responseText = await res.text();
    if (!responseText) {
      throw new Error(`Request failed (${res.status})`);
    }

    try {
      const parsed = JSON.parse(responseText) as { error?: string; message?: string };
      throw new Error(parsed.error || parsed.message || `Request failed (${res.status})`);
    } catch {
      throw new Error(responseText);
    }
  }

  return res.json();
}
