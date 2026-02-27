# ScholarAI

ScholarAI is a production-oriented AI learning workspace inspired by NotebookLM, built with Next.js 14 App Router, TypeScript, Firebase, and OpenAI APIs.

## Features

- Firebase Authentication with protected routes
- Per-user notebooks with full lifecycle (create, rename, delete)
- Source ingestion for PDF/TXT/DOCX
- RAG chat with retrieval and streaming responses
- Citations and context viewer support in chat UI
- Quiz generation + auto-grading + history scoring
- Flashcards with spaced repetition metadata and mastery tracking
- Mind map generation and interactive rendering
- Knowledge gap analysis and roadmap suggestions
- Study mode (summary, guide, FAQ, timeline, debate, research gaps)
- Audio overview generation (OpenAI TTS) and MP3 download
- Progress analytics dashboard with line and pie charts
- Loading skeletons, error handling, and API rate limiting

## Tech Stack

- Frontend: Next.js 14, TypeScript, Tailwind CSS, Framer Motion, Zustand, React Flow, Recharts
- Backend: Next.js API Routes, Firebase Auth + Firestore + Storage, OpenAI chat + embeddings + TTS
- Parsing: pdf-parse + Mammoth (DOCX)

## Folder Structure

- `app` — App Router pages + API routes
- `components` — reusable UI and notebook workspace components
- `lib` — core services (auth, rag, openai, processing, firestore)
- `firebase` — Firebase Admin/Client initialization
- `utils` — parsing, response helpers, coverage helpers
- `env` — env setup notes

## Setup

1. Install dependencies

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and fill values for:
- `OPENAI_API_KEY`
- `CHAT_MODEL`
- `EMBEDDING_MODEL`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `FIREBASE_STORAGE_BUCKET`
- `FIREBASE_WEB_API_KEY`
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

3. Run development server

```bash
npm run dev
```

4. Open app
- `http://localhost:3000`

## Quality Commands

```bash
npm run lint
npm run lint:fix
npm run typecheck
npm run format:check
```

## Health Check

- `GET /api/health` returns service status and timestamp for uptime probes.

## RAG Flow

1. Upload source files
2. Parse text from files
3. Chunk text (~800–1000 tokens)
4. Generate OpenAI embeddings per chunk
5. Store chunks + embeddings in Firestore
6. Embed user query
7. Cosine similarity retrieval for top chunks
8. Prompt OpenAI with strict source context
9. Stream answer and persist chat + citations

## Production Notes

- Replace in-memory rate limit with Redis for distributed scale.
- Move background processing to queue workers (BullMQ/SQS) for heavy loads.
- Use signed URL delivery for large audio artifacts.
- Add structured logging and tracing.
- Enable secure cookie settings and HTTPS in production.

## Deployment

See `VERCEL_DEPLOYMENT.md` for full deployment instructions.
