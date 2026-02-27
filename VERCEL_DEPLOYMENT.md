# Vercel Deployment Guide

## 1) Push to Git Repository
- Push this project to GitHub/GitLab/Bitbucket.

## 2) Create Vercel Project
- Import the repository in Vercel.
- Framework preset: `Next.js`.

## 3) Add Environment Variables
Set all keys from your `.env.local` in Vercel Project Settings > Environment Variables.

Required for core AI:
- `OPENAI_API_KEY`
- `CHAT_MODEL`
- `EMBEDDING_MODEL`

Also required:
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

Optional (audio route only):
- `TTS_MODEL`

## 4) Build Settings
- Install Command: `npm install`
- Build Command: `npm run build`
- Output: `.next`

## 5) Runtime Notes
- API routes that parse uploads/audio use Node.js runtime (`runtime = "nodejs"`).
- Ensure Firebase service-account variables are configured correctly in Vercel.

## 6) Post Deploy Checks
- Register a user and login.
- Create a notebook.
- Upload PDF/TXT/DOCX and confirm source status transitions to `ready`.
- Run chat, quiz, flashcards, mindmap, gap analysis, and audio generation.
