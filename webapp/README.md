# Vorsha

**Vorsha** is an offline-first AI text and real-time voice assistant for **Bangladesh government citizen services and civic law** in **Bangla (বাংলা)** and **English**.

All AI inference, document retrieval (RAG), speech-to-text (STT), and text-to-speech (TTS) run **100% locally** on your machine — keeping **Supabase** strictly for authentication, user profiles, and persistent multi-turn chat/voice history.

---

## Key Features

- **Offline Hybrid RAG** — Indexes official citizen-service guides (`.docx`) and the Bangladesh Constitution (`.pdf`) from `others/rag/` into a local SQLite FTS5 + vector database (`data/rag/chunks.sqlite`) with clickable inline `[1]` citation pills and excerpt preview modals.
- **Local LLM (`gemma3:4b` via Ollama)** — Runs cleanly on a 6 GB GPU (e.g., Intel Arc A380) because embeddings, STT, and TTS run on CPU.
- **Real-Time Bilingual Voice Assistant** — Captures clean **16 kHz mono PCM WAV** in the browser with RMS voice-activity auto-endpointing, live audio-reactive bars, turn-based STT (`faster-whisper` `turbo`), concise spoken responses, **word-by-word live AI captions** synced to audio playback, and a **Speak** interrupt button.
- **Fast Local TTS** — Bangla via `facebook/mms-tts-ben` (with acronym transliteration such as `NID` → `এনআইডি`, `e-Passport` → `ই-পাসপোর্ট`) and sub-second English via Piper (`en_US-lessac-medium`).
- **Formatted Markdown Responses** — Safe custom renderer supporting headings, bold/italic, inline code, fenced code blocks, safe links, blockquotes, tables, orange bullet lists, English/Bangla numbered step badges, and clickable RAG citation chips.
- **Dual-Script Typography** — **TBJ Frigtal Sans** for English/Latin and **Shadhinata220** (`Li Shadhinata2 2.0 Unicode`) for Bangla (`U+0964–0965`, `U+0980–09FF`).
- **Auth & Persistent History** — Email/password auth with Supabase, automatic redirect to `/chats` when already signed in, profile photo & language preferences, and multi-turn chat/voice history saved in Postgres SQL (with local caching).

---

## Architecture

```mermaid
flowchart LR
  Browser["Next.js 16 Web App\n(localhost:3000)"]
  Supa["Supabase\nAuth · Profiles · Chats · Messages"]
  API["Next.js API Routes\n/api/chat · /api/stt · /api/tts · /api/health"]
  Ollama["Ollama (GPU)\ngemma3:4b (127.0.0.1:11434)"]
  Sidecar["FastAPI Sidecar (CPU, 127.0.0.1:8001)\nRAG · faster-whisper turbo · MMS-TTS-Ben · Piper"]
  DB[("data/rag/chunks.sqlite\nFTS5 + multilingual-e5-small")]

  Browser <--> Supa
  Browser <--> API
  API <--> Ollama
  API <--> Sidecar
  Sidecar <--> DB
```

| Layer | Technology / Model | Runs On |
|---|---|---|
| **Web Frontend & API** | Next.js `16.4.6` (Turbopack), React `19.3`, Tailwind CSS v4 | Local (`:3000`) |
| **Auth & Chat History** | Supabase Auth (email/password) + Postgres SQL | Cloud / Supabase |
| **Local LLM** | `gemma3:4b` via Ollama | GPU (`:11434`) |
| **RAG Embeddings** | `intfloat/multilingual-e5-small` + SQLite FTS5 | CPU (`:8001`) |
| **Speech-to-Text (STT)** | `faster-whisper` (`turbo`, `int8`, `bn`/`en` routing) | CPU (`:8001`) |
| **Bangla TTS** | `facebook/mms-tts-ben` (VITS) | CPU (`:8001`) |
| **English TTS** | Piper `en_US-lessac-medium.onnx` | CPU (`:8001`) |

---

## Quick Start

For full step-by-step instructions for **Windows, macOS, and Linux**, see **[SETUP.md](./SETUP.md)**.

**Windows (after one-time setup):**

1. Copy/create `.env.local` (see [Environment Variables](#environment-variables)).
2. Double-click **`Start Vorsha Local.bat`** — it checks ports `11434`, `8001`, and `3000` so running services aren't duplicated, builds `data/rag/chunks.sqlite` if missing, and starts Ollama, the local voice/RAG sidecar, and Next.js.
3. Open **http://localhost:3000** (logged-in users redirect straight to `/chats`).

---

## Environment Variables

Create `webapp/.env.local` (never commit this file — it is ignored by `.gitignore`):

| Variable | Required | Default / Example | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | `https://<project-ref>.supabase.co` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | `<legacy-anon-jwt-key>` | Supabase anon key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` also read) |
| `LOCAL_OLLAMA_URL` | No | `http://127.0.0.1:11434` | Local Ollama server URL |
| `LOCAL_OLLAMA_MODEL` | No | `gemma3:4b` | Ollama model tag |
| `LOCAL_VOICE_URL` | No | `http://127.0.0.1:8001` | Local FastAPI voice & RAG sidecar URL |
| `LOCAL_RAG_DB` | No | `./data/rag/chunks.sqlite` | Path to local SQLite RAG index |

---

## API Routes

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | Reports Ollama, `gemma3:4b`, voice sidecar, RAG chunk count, STT, and TTS readiness |
| `/api/chat` | `POST` | Retrieves local RAG excerpts and generates grounded Markdown (`text`) or concise spoken (`voice`) replies via Ollama |
| `/api/stt` | `POST` | Proxies uploaded audio (`multipart/form-data`, `.wav`/`.webm`/etc.) to local `faster-whisper` |
| `/api/tts` | `POST` | Synthesizes Bangla (`mms-tts-ben`) or English (Piper) `audio/wav` speech locally |

---

## Project Structure

```text
webapp/
├── app/
│   ├── api/                    # /chat, /health, /stt, /tts server routes
│   ├── auth/                   # /auth, /auth/login, /auth/signup, /auth/forgot-password
│   ├── chats/                  # Unified chat, voice, settings & upgrade shell
│   ├── settings/               # Redirects → /chats?view=settings
│   ├── upgrade/                # Redirects → /chats?view=upgrades
│   ├── voice/                  # Redirects → /chats?view=voice
│   ├── global.css              # Design tokens, Shadhinata220 + TBJ Frigtal Sans faces
│   ├── layout.tsx              # Root layout & animated background
│   └── page.tsx                # Landing page (redirects logged-in users → /chats)
├── components/
│   ├── auth/                   # AuthGuard, LoginForm, AuthSplitCard, AuthShaderBackground
│   ├── chats/                  # ChatThread, ChatComposer, VoicePanel, MarkdownMessage, AudioMessagePlayer, UpgradePanel
│   └── ui/                     # Reusable Button & Input components
├── data/rag/                   # Generated chunks.sqlite (gitignored)
├── lib/                        # supabase.ts, local-rag.ts, types.ts
├── local-voice/                # FastAPI sidecar (server.py, requirements.txt, models/)
├── others/
│   ├── rag/                    # Official .docx citizen guides & Bangladesh Constitution.pdf
│   └── supabse/schema.sql      # Supabase Postgres schema (profiles, chats, messages)
├── public/assets/              # Logos, auth cover, Material Symbols, Shadhinata220, TBJFrigtalSans
├── scripts/ingest_rag.py       # Offline RAG indexer for others/rag/
├── Start Vorsha Local.bat      # Windows port-aware one-click launcher
├── SETUP.md                    # Detailed Windows / macOS / Linux local setup guide
└── README.md
```

---

## Adding New Offline Documents

1. Place `.docx` or `.pdf` files inside `others/rag/`.
2. Rebuild the local index from `webapp/`:
   ```bash
   # Windows
   local-voice\.venv\Scripts\python.exe scripts\ingest_rag.py

   # macOS / Linux
   local-voice/.venv/bin/python scripts/ingest_rag.py
   ```
   *(Pass `--no-embeddings` for an instant FTS5-only index.)*
3. The running sidecar automatically detects the updated `data/rag/chunks.sqlite` timestamp and reloads it.

---

## Important Note on Local vs. Cloud Deployment

Because Ollama (`127.0.0.1:11434`) and the voice/RAG sidecar (`127.0.0.1:8001`) run locally on your PC, deploying the Next.js UI alone (e.g., to Vercel) will only serve the UI unless you also host or tunnel those backend services.
