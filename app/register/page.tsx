"use client";

import { useState } from "react";
import { auth } from "@/lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleRegister = async () => {
    try {
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      const idToken = await credential.user.getIdToken();
      document.cookie = `nn_session=${encodeURIComponent(idToken)}; path=/; SameSite=Lax`;
      router.push("/dashboard");
    } catch (error: unknown) {
      alert(error instanceof Error ? error.message : "Registration failed");
    }
  };

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="p-6 shadow-xl rounded-xl w-96 space-y-4">
        <h1 className="text-2xl font-bold">Register</h1>
        <input
          className="w-full border p-2 rounded"
          placeholder="Email"
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          className="w-full border p-2 rounded"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          onClick={handleRegister}
          className="w-full bg-black text-white p-2 rounded"
        >
          Register
        </button>
      </div>
    </div>
  );
}
