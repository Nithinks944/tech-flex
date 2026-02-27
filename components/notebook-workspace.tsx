"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import ReactFlow, { Background, Controls, Edge, Node } from "react-flow-renderer";
import { LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import AudioPlayer from "@/components/AudioPlayer";
import { api } from "@/lib/api";

type Props = {
  notebookId: string;
};

type TabKey = "chat" | "study" | "quiz" | "flashcards" | "mindmap" | "audio" | "progress";

type SourceItem = {
  _id: string;
  name: string;
  wordCount?: number;
  tokenCount?: number;
  knowledgeCoverage?: number;
  status?: "processing" | "ready" | "failed";
  error?: string;
};

type ChatMessage = {
  _id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ sourceName: string; paragraph: number }>;
  contextChunks?: string[];
};

type StudyResponse = {
  summary?: string;
  studyGuide?: string;
  faq?: string[];
  debateMode?: { pro?: string; con?: string };
};

type QuizQuestion = {
  question: string;
  options?: string[];
  answer?: string;
  userAnswer?: string;
  isCorrect?: boolean;
};

type QuizResponse = {
  _id: string;
  title: string;
  questions: QuizQuestion[];
  scorePercent?: number;
};

type Flashcard = {
  topic: string;
  difficulty: string;
  front: string;
  back: string;
  mastered: boolean;
  nextReviewAt: string;
};

type FlashcardSet = {
  _id: string;
  cards: Flashcard[];
};

type MindmapNodeData = {
  id: string;
  label: string;
  children?: MindmapNodeData[];
};

type MindmapResponse = {
  data?: {
    root?: MindmapNodeData;
  };
};

type GapResponse = {
  coveragePercent?: number;
  weakAreas?: string[];
  missingConcepts?: string[];
  roadmap?: string[];
};

type AudioItem = {
  _id: string;
  title: string;
  audioBase64: string;
};

type TopicCoverageItem = {
  topic: string;
  percent: number;
};

type ProgressResponse = {
  totalSources: number;
  totalTokens: number;
  quizAverage: number;
  flashcardsMastered: number;
  knowledgeGapPercent: number;
  estimatedStudyMinutes: number;
  improvementTrend: number[];
  topicCoverage: TopicCoverageItem[];
};

export function NotebookWorkspace({ notebookId }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("chat");
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState("");
  const [study, setStudy] = useState<StudyResponse | null>(null);
  const [quiz, setQuiz] = useState<QuizResponse | null>(null);
  const [flashcards, setFlashcards] = useState<FlashcardSet | null>(null);
  const [mindmap, setMindmap] = useState<MindmapResponse | null>(null);
  const [gap, setGap] = useState<GapResponse | null>(null);
  const [audio, setAudio] = useState<AudioItem[]>([]);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [prompt, setPrompt] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [src, msgs, gapRes, audioRes, progressRes] = await Promise.all([
        api<SourceItem[]>(`/api/sources?notebookId=${notebookId}`),
        api<ChatMessage[]>(`/api/messages?notebookId=${notebookId}`),
        api<GapResponse | null>(`/api/gapanalysis?notebookId=${notebookId}`),
        api<AudioItem[]>(`/api/audio?notebookId=${notebookId}`),
        api<ProgressResponse>(`/api/progress?notebookId=${notebookId}`)
      ]);
      setSources(src);
      setMessages(msgs);
      setGap(gapRes);
      setAudio(audioRes);
      setProgress(progressRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notebook");
    } finally {
      setLoading(false);
    }
  }, [notebookId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const hasProcessing = sources.some((source) => source.status === "processing");
    if (!hasProcessing) return;

    const interval = setInterval(() => {
      loadAll();
    }, 3000);

    return () => clearInterval(interval);
  }, [sources, loadAll]);

  async function onUpload(files: FileList | null) {
    if (!files?.length) return;
    const form = new FormData();
    form.append("notebookId", notebookId);
    Array.from(files).forEach((file) => form.append("files", file));

    await fetch("/api/upload", {
      method: "POST",
      body: form,
      credentials: "include"
    });

    await loadAll();
  }

  async function askQuestion() {
    if (!prompt.trim()) return;
    setStreaming(true);
    setError("");

    const userMsg: ChatMessage = { _id: crypto.randomUUID(), role: "user", content: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt("");

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ notebookId, message: prompt })
    });

    if (!res.ok || !res.body) {
      setError("Chat failed");
      setStreaming(false);
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let assistantText = "";
    const assistantId = crypto.randomUUID();
    setMessages((prev) => [...prev, { _id: assistantId, role: "assistant", content: "" }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      assistantText += decoder.decode(value, { stream: true });
      setMessages((prev) => prev.map((m) => (m._id === assistantId ? { ...m, content: assistantText } : m)));
    }

    setStreaming(false);
    await loadAll();
  }

  async function generateStudy() {
    const res = await api<StudyResponse>("/api/study", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    setStudy(res);
    setActiveTab("study");
  }

  async function generateQuiz() {
    const res = await api<QuizResponse>("/api/quiz", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    setQuiz(res);
    setActiveTab("quiz");
  }

  async function gradeQuiz() {
    if (!quiz) return;
    const answers: Record<number, string> = {};
    quiz.questions.forEach((_question, i: number) => {
      answers[i] = (document.getElementById(`quiz-${i}`) as HTMLInputElement)?.value || "";
    });

    const graded = await api<QuizResponse>("/api/quiz", {
      method: "POST",
      body: JSON.stringify({ notebookId, mode: "grade", attemptId: quiz._id, answers })
    });

    setQuiz(graded);
    await loadAll();
  }

  async function generateFlashcards() {
    const res = await api<FlashcardSet>("/api/flashcards", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    setFlashcards(res);
    setActiveTab("flashcards");
  }

  async function toggleMastered(index: number, mastered: boolean) {
    if (!flashcards) return;
    const updated = await api<FlashcardSet>("/api/flashcards", {
      method: "PATCH",
      body: JSON.stringify({ setId: flashcards._id, index, mastered })
    });
    setFlashcards(updated);
    await loadAll();
  }

  async function generateMindmap() {
    const res = await api<MindmapResponse>("/api/mindmap", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    setMindmap(res);
    setActiveTab("mindmap");
  }

  async function analyzeGap() {
    const res = await api<GapResponse>("/api/gapanalysis", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    setGap(res);
    await loadAll();
  }

  async function generateAudio() {
    await api<{ _id: string }>("/api/audio", {
      method: "POST",
      body: JSON.stringify({ notebookId })
    });
    await loadAll();
    setActiveTab("audio");
  }

  const nodesAndEdges = useMemo(() => {
    if (!mindmap?.data?.root) return { nodes: [], edges: [] as Edge[] };
    const nodes: Node[] = [];
    const edges: Edge[] = [];

    function walk(node: MindmapNodeData, parent: string | null, depth: number, index: number) {
      nodes.push({
        id: node.id,
        data: { label: node.label },
        position: { x: depth * 220, y: index * 120 }
      });

      if (parent) {
        edges.push({ id: `${parent}-${node.id}`, source: parent, target: node.id });
      }

      (node.children || []).forEach((child, childIndex: number) => walk(child, node.id, depth + 1, index + childIndex + 1));
    }

    walk(mindmap.data.root, null, 0, 0);
    return { nodes, edges };
  }, [mindmap]);

  return (
    <div className="min-h-screen p-4">
      <div className="mb-4 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
        <div className="text-lg font-semibold">NeuroNote AI</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setDarkMode((v) => !v)}>
            {darkMode ? "Light" : "Dark"} Mode
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await api("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            }}
          >
            Logout
          </Button>
        </div>
      </div>

      {error && <p className="mb-3 text-sm text-red-500">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[280px_1fr_360px]">
        <Card className="h-[calc(100vh-120px)] space-y-3 overflow-y-auto">
          <h2 className="font-semibold">Sources</h2>
          <Input type="file" multiple onChange={(e) => onUpload(e.target.files)} />
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : (
            sources.map((source) => (
              <div key={source._id} className="rounded-xl border border-border p-3 text-sm">
                <p className="font-medium">{source.name}</p>
                <p className="text-xs text-muted-foreground">
                  Status: {source.status === "ready" ? "Ready" : source.status === "failed" ? "Failed" : "Processing..."}
                </p>
                <p className="text-muted-foreground">Words: {source.wordCount || 0}</p>
                <p className="text-muted-foreground">Tokens: {source.tokenCount || 0}</p>
                <p className="text-muted-foreground">Coverage: {source.knowledgeCoverage || 0}%</p>
                {source.error ? <p className="mt-1 text-xs text-red-500">{source.error}</p> : null}
                <div className="mt-2 flex gap-2">
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await api(`/api/sources/${source._id}`, { method: "DELETE" });
                      await loadAll();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>

        <Card className="h-[calc(100vh-120px)] overflow-hidden p-0">
          <div className="flex flex-wrap gap-2 border-b border-border p-3">
            {(["chat", "study", "quiz", "flashcards", "mindmap", "audio", "progress"] as TabKey[]).map((tab) => (
              <Button key={tab} variant={activeTab === tab ? "default" : "outline"} onClick={() => setActiveTab(tab)}>
                {tab}
              </Button>
            ))}
          </div>

          <div className="h-[calc(100%-64px)] overflow-y-auto p-4">
            {activeTab === "chat" && (
              <div className="space-y-4">
                <div className="h-[55vh] space-y-3 overflow-y-auto rounded-xl border border-border p-3">
                  {messages.map((m) => (
                    <motion.div
                      key={m._id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`rounded-xl p-3 text-sm ${m.role === "assistant" ? "bg-muted" : "bg-primary/10"}`}
                    >
                      <p className="mb-1 text-xs uppercase text-muted-foreground">{m.role}</p>
                      <p>{m.content}</p>
                      {!!m.citations?.length && (
                        <details className="mt-2 text-xs text-muted-foreground">
                          <summary>Citations</summary>
                          {m.citations.map((c, i) => (
                            <p key={i}>
                              {c.sourceName} · paragraph {c.paragraph}
                            </p>
                          ))}
                        </details>
                      )}
                      {!!m.contextChunks?.length && (
                        <details className="mt-2 text-xs text-muted-foreground">
                          <summary>Context Viewer</summary>
                          {m.contextChunks.map((chunk, i) => (
                            <p key={i} className="mt-1 line-clamp-4">
                              {chunk}
                            </p>
                          ))}
                        </details>
                      )}
                    </motion.div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask anything from your uploaded sources..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                  <Button onClick={askQuestion} disabled={streaming}>
                    {streaming ? "Streaming..." : "Send"}
                  </Button>
                </div>
              </div>
            )}

            {activeTab === "study" && (
              <div className="space-y-3">
                <Button onClick={generateStudy}>Generate Study Mode</Button>
                {study && (
                  <div className="space-y-3 text-sm">
                    <Card>
                      <h3 className="mb-2 font-semibold">Summary</h3>
                      <p>{study.summary}</p>
                      <div className="mt-3">
                        <AudioPlayer text={study.summary || ""} />
                      </div>
                    </Card>
                    <Card>
                      <h3 className="mb-2 font-semibold">Study Guide</h3>
                      <p>{study.studyGuide}</p>
                    </Card>
                    <Card>
                      <h3 className="mb-2 font-semibold">FAQ</h3>
                      {(study.faq || []).map((f: string, i: number) => (
                        <p key={i}>• {f}</p>
                      ))}
                    </Card>
                    <Card>
                      <h3 className="mb-2 font-semibold">Debate Mode</h3>
                      <p><strong>Pro:</strong> {study.debateMode?.pro}</p>
                      <p><strong>Con:</strong> {study.debateMode?.con}</p>
                    </Card>
                  </div>
                )}
              </div>
            )}

            {activeTab === "quiz" && (
              <div className="space-y-3">
                <Button onClick={generateQuiz}>Generate Quiz</Button>
                {quiz && (
                  <Card>
                    <h3 className="mb-3 font-semibold">{quiz.title}</h3>
                    <div className="space-y-3">
                      {quiz.questions?.map((q, i: number) => (
                        <div key={i} className="rounded-xl border border-border p-3 text-sm">
                          <p className="font-medium">{i + 1}. {q.question}</p>
                          {!!q.options?.length && <p className="mt-1 text-muted-foreground">Options: {q.options.join(" | ")}</p>}
                          <Input id={`quiz-${i}`} placeholder="Your answer" className="mt-2" defaultValue={q.userAnswer || ""} />
                          {q.userAnswer && (
                            <p className={`mt-2 text-xs ${q.isCorrect ? "text-green-600" : "text-red-500"}`}>
                              {q.isCorrect ? "Correct" : `Incorrect · Correct: ${q.answer}`}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <Button onClick={gradeQuiz}>Auto-grade</Button>
                      {quiz.scorePercent !== undefined && <p className="text-sm">Score: {quiz.scorePercent}%</p>}
                    </div>
                  </Card>
                )}
              </div>
            )}

            {activeTab === "flashcards" && (
              <div className="space-y-3">
                <Button onClick={generateFlashcards}>Generate Flashcards</Button>
                <div className="grid gap-3 md:grid-cols-2">
                  {flashcards?.cards?.map((card, index: number) => (
                    <motion.div key={index} whileHover={{ scale: 1.01 }} className="rounded-xl border border-border p-3">
                      <p className="text-xs text-muted-foreground">{card.topic} · {card.difficulty}</p>
                      <p className="mt-2 font-medium">{card.front}</p>
                      <p className="mt-2 text-sm text-muted-foreground">{card.back}</p>
                      <div className="mt-3 flex gap-2">
                        <Button variant="outline" onClick={() => toggleMastered(index, !card.mastered)}>
                          {card.mastered ? "Unmaster" : "Mark Mastered"}
                        </Button>
                        <span className="self-center text-xs text-muted-foreground">Next: {new Date(card.nextReviewAt).toLocaleDateString()}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "mindmap" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Button onClick={generateMindmap}>Generate Mind Map</Button>
                  <Button variant="outline" onClick={() => window.print()}>Export PNG</Button>
                </div>
                <div className="h-[60vh] rounded-xl border border-border">
                  <ReactFlow nodes={nodesAndEdges.nodes} edges={nodesAndEdges.edges} fitView>
                    <Background />
                    <Controls />
                  </ReactFlow>
                </div>
              </div>
            )}

            {activeTab === "audio" && (
              <div className="space-y-3">
                <Button onClick={generateAudio}>Generate Audio Overview</Button>
                {audio.map((item) => (
                  <Card key={item._id}>
                    <p className="mb-2 font-medium">{item.title}</p>
                    <audio controls src={`data:audio/mp3;base64,${item.audioBase64}`} className="w-full" />
                    <a
                      className="mt-2 inline-block text-sm text-primary"
                      download={`${item.title}.mp3`}
                      href={`data:audio/mp3;base64,${item.audioBase64}`}
                    >
                      Download MP3
                    </a>
                  </Card>
                ))}
              </div>
            )}

            {activeTab === "progress" && (
              <div className="space-y-3">
                <Card>
                  <h3 className="mb-2 font-semibold">Performance Dashboard</h3>
                  {progress && (
                    <div className="grid gap-2 text-sm md:grid-cols-2">
                      <p>Total Sources: {progress.totalSources}</p>
                      <p>Total Tokens: {progress.totalTokens}</p>
                      <p>Quiz Avg: {progress.quizAverage}%</p>
                      <p>Flashcards Mastered: {progress.flashcardsMastered}</p>
                      <p>Knowledge Gap: {progress.knowledgeGapPercent}%</p>
                      <p>Study Time: {progress.estimatedStudyMinutes} min</p>
                    </div>
                  )}
                </Card>

                <Card>
                  <h4 className="mb-2 font-semibold">Improvement Trend</h4>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={(progress?.improvementTrend || []).map((v, i: number) => ({ name: i + 1, score: v }))}>
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Line dataKey="score" stroke="#4f46e5" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card>
                  <h4 className="mb-2 font-semibold">Topic Coverage</h4>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={progress?.topicCoverage || []} dataKey="percent" nameKey="topic" outerRadius={80}>
                          {(progress?.topicCoverage || []).map((_, i: number) => (
                            <Cell key={i} fill={["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#f43f5e"][i % 5]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </Card>

        <Card className="h-[calc(100vh-120px)] space-y-3 overflow-y-auto">
          <h2 className="font-semibold">Notes + Insights</h2>
          <Textarea
            placeholder="Take notes while studying..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[180px]"
          />
          <Button variant="outline" onClick={analyzeGap}>Refresh Knowledge Gap Analysis</Button>

          {gap && (
            <div className="space-y-3 text-sm">
              <Card>
                <p className="font-medium">Knowledge Coverage: {gap.coveragePercent || 0}%</p>
              </Card>
              <Card>
                <h3 className="mb-1 font-medium">Weak Coverage Areas</h3>
                {(gap.weakAreas || []).map((item: string, i: number) => (
                  <p key={i}>• {item}</p>
                ))}
              </Card>
              <Card>
                <h3 className="mb-1 font-medium">Missing Concepts</h3>
                {(gap.missingConcepts || []).map((item: string, i: number) => (
                  <p key={i}>• {item}</p>
                ))}
              </Card>
              <Card>
                <h3 className="mb-1 font-medium">Roadmap</h3>
                {(gap.roadmap || []).map((item: string, i: number) => (
                  <p key={i}>• {item}</p>
                ))}
              </Card>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
