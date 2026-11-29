# VoiceMock

VoiceMock is a voice-first AI mock interview practice application designed for Indian students and fresh graduates. Candidates can describe their target role, experience level, topics, and difficulty by speaking (with editable text fallback), optionally upload a PDF resume, answer one spoken question at a time with adaptive follow-ups, and review an evidence-based post-interview assessment report.

## Features

- **Voice-First Setup & Editable Transcripts**: Uses browser Speech Recognition (`en-IN` / `en-US` with editable text and keyboard fallback).
- **Optional PDF Resume Parsing**: Extracts text from uploaded `.pdf` resumes server-side (`unpdf`) to tailor questions.
- **Live Voice Interview**: Reads questions aloud via browser Text-to-Speech with **Repeat Question**, **Pause / Resume**, and **End Interview** controls.
- **AI Mode + Built-In Demo Mode**: Uses the Google Gemini API (`@google/genai`) when `GEMINI_API_KEY` is configured, and automatically runs in **Demo Mode** when no API key is set.
- **Assessment Report**: Summarizes Communication, Technical Understanding, Problem-Solving, Strengths, Areas to Improve, Actionable Suggestions, and the full transcript.

## Prerequisites

- **Node.js 22+** (required to run `node server.ts` in production mode) and **npm**
- Or **Docker** and **Docker Compose**

## Environment Setup

Copy `.env.example` to `.env` if you want to customize settings:

```bash
cp .env.example .env
```

- `PORT` (default `3000`): Port the application listens on.
- `GEMINI_API_KEY` (optional): Set a Google Gemini API key to enable live Gemini-powered questions and feedback. Leave empty or omit `.env` completely to run in **Demo Mode**.
- `APP_URL` (optional): Base URL of the running application (defaults to `http://localhost:3000`).

## Running Locally

Install dependencies:

```bash
npm install
```

### Development Mode (port 3000)

```bash
npm run dev
```

### Production Build & Start (port 3000)

```bash
npm run build
NODE_ENV=production npm start
```

Open `http://localhost:3000` in a Chromium-based browser (Chrome or Edge recommended for Web Speech API support; keyboard fallback works in all browsers).

## Running with Docker Compose

Build and start the application on port `3000`:

```bash
docker compose up --build
```

To run with a Gemini API key:

```bash
GEMINI_API_KEY=your_api_key docker compose up --build
```

Then open `http://localhost:3000`.
