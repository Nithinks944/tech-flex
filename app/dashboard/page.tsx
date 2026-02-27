"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type NotebookItem = {
  _id: string;
  title: string;
  description?: string;
};

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [notebooks, setNotebooks] = useState<NotebookItem[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<NotebookItem[]>("/api/notebooks");
      setNotebooks(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load notebooks";
      setError(message);
      setNotebooks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  async function createNotebook() {
    if (!title.trim()) return;
    setError("");
    try {
      await api("/api/notebooks", {
        method: "POST",
        body: JSON.stringify({ title })
      });
      setTitle("");
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create notebook";
      setError(message);
    }
  }

  useEffect(() => {
    if (!user) return;
    load();
  }, [user, load]);

  if (authLoading) return <div>Loading...</div>;
  if (!user) return <div>Please login</div>;

  return (
    <main className="mx-auto max-w-5xl p-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Notebooks</h1>
        <Link href="/">
          <Button variant="outline">Home</Button>
        </Link>
      </div>
      <Card className="mb-4 flex gap-2">
        <Input placeholder="New notebook title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button onClick={createNotebook}>Create</Button>
      </Card>

      {error && <Card className="mb-4 text-sm text-red-500">{error}</Card>}

      {loading ? (
        <Card>Loading notebooks...</Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {notebooks.map((notebook) => (
            <Card key={notebook._id}>
              <h3 className="font-medium">{notebook.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{notebook.description || "No description"}</p>
              <div className="mt-3 flex gap-2">
                <Link href={`/notebooks/${notebook._id}`}>
                  <Button>Open</Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={async () => {
                    const newTitle = window.prompt("Rename notebook", notebook.title);
                    if (!newTitle) return;
                    await api(`/api/notebooks/${notebook._id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ title: newTitle })
                    });
                    await load();
                  }}
                >
                  Rename
                </Button>
                <Button
                  variant="outline"
                  onClick={async () => {
                    await api(`/api/notebooks/${notebook._id}`, { method: "DELETE" });
                    await load();
                  }}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
