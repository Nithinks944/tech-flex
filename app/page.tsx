import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">NeuroNote AI</h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        A production-ready AI learning workspace with source-grounded chat, quizzes, flashcards, mind maps, and knowledge
        gap analysis.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/login">
          <Button>Sign In</Button>
        </Link>
        <Link href="/register">
          <Button variant="outline">Create Account</Button>
        </Link>
      </div>
    </main>
  );
}
