# Local Setup Guide (Windows, macOS & Linux)

This guide walks through setting up and running **Vorsha** locally from scratch on **Windows**, **macOS**, and **Linux**.

---

## Hardware & Software Requirements

- **Node.js:** `20+` (includes `npm`)
- **Python:** **`3.11` or `3.12`** recommended *(PyTorch and `faster-whisper` wheels lag behind brand-new Python releases such as 3.13–3.15)*
- **FFmpeg:** Installed on `PATH` *(used as fallback decoder for non-WAV uploads; browser voice mode sends 16 kHz PCM WAV directly)*
- **Ollama:** Running locally with `gemma3:4b` (~3.3 GB download)
- **RAM / VRAM:**
  - **16 GB RAM** recommended (audio & embedding models run on CPU)
  - **6 GB VRAM GPU** (e.g., Intel Arc A380, RTX 2060/3060) or Apple Silicon unified memory (8–16 GB+) for smooth `gemma3:4b` inference
- **Disk space:** ~7–8 GB free (Ollama `gemma3:4b`, `faster-whisper` `turbo`, `facebook/mms-tts-ben`, `multilingual-e5-small`, Piper English voice, and Python packages)
- **Supabase project:** Free tier is sufficient (used **only** for Auth, `profiles`, `chats`, and `messages` — no `pgvector` or online RAG)

---

## 1. Set Up Supabase (All OS)

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **Authentication → Providers → Email** and make sure **Email** is enabled.
   - *(Optional for local testing)* Turn off **Confirm email** if you want immediate login after signup without clicking an email link.
3. Go to **Authentication → URL Configuration** and add `http://localhost:3000/auth/login` to **Redirect URLs**.
4. Go to **SQL Editor → New query**, paste the full contents of **`others/supabse/schema.sql`**, and click **Run**.
   - Safe to re-run on existing projects (uses `if not exists`, `add column if not exists`, and `drop policy if exists`).
5. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **Legacy `anon` public JWT key** (starts with `eyJ...`) — *use this key if you hit `Invalid API key` with newer `sb_publishable_...` keys.*

---

## 2. Configure `.env.local` (All OS)

Create `webapp/.env.local` with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-jwt-key>

LOCAL_OLLAMA_URL=http://127.0.0.1:11434
LOCAL_OLLAMA_MODEL=gemma3:4b
LOCAL_VOICE_URL=http://127.0.0.1:8001
LOCAL_RAG_DB=./data/rag/chunks.sqlite
```

*(Optional overrides supported by `local-voice/server.py`: `WHISPER_MODEL`, `MMS_BEN_MODEL`, `PIPER_EN_MODEL`.)*

---

## 3. Windows Setup

### 3.1 Install Prerequisites (PowerShell)

```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.12
winget install Gyan.FFmpeg
winget install Ollama.Ollama
```

Restart your terminal after installing so `node`, `py`, `ffmpeg`, and `ollama` are on `PATH`.

Verify versions:

```powershell
node -v
py -3.12 --version
ffmpeg -version
```

### 3.2 Pull the Local LLM

```powershell
ollama pull gemma3:4b
```

*(If `ollama` isn't on `PATH` yet, run `& "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe" pull gemma3:4b`.)*

### 3.3 Install Web App Dependencies

From `webapp\`:

```powershell
npm install
```

### 3.4 Set Up the Python Voice & RAG Sidecar

```powershell
cd local-voice
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 3.5 Download the English Piper TTS Voice

Download both model files into `local-voice\models\`:

```powershell
New-Item -ItemType Directory -Force -Path models | Out-Null
curl.exe -L -o models\en_US-lessac-medium.onnx "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
curl.exe -L -o models\en_US-lessac-medium.onnx.json "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json"
```

Return to `webapp\`:

```powershell
cd ..
```

*(Bangla `facebook/mms-tts-ben`, `intfloat/multilingual-e5-small`, and `faster-whisper` `turbo` download automatically to your Hugging Face cache on first use.)*

### 3.6 Build the Offline RAG Index

From `webapp\`:

```powershell
.\local-voice\.venv\Scripts\python.exe scripts\ingest_rag.py
```

*(Add `--no-embeddings` if you want a quick lexical FTS5-only index.)*

### 3.7 Run Vorsha on Windows

**Option A — One-click launcher (recommended):**

Double-click **`Start Vorsha Local.bat`** inside `webapp\`. It checks ports `11434`, `8001`, and `3000` first, skips anything already running, builds `data\rag\chunks.sqlite` if missing, and launches Ollama, the sidecar, and Next.js.

**Option B — Manual (3 terminals from `webapp\`):**

```powershell
# Terminal 1 (skip if Ollama is already running in the system tray)
ollama serve

# Terminal 2
cd local-voice
.\.venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8001

# Terminal 3
npm run dev
```

Open **http://localhost:3000**.

---

## 4. macOS Setup (Apple Silicon & Intel)

### 4.1 Install Prerequisites (Homebrew)

```bash
brew install node python@3.12 ffmpeg ollama
```

### 4.2 Start Ollama & Pull `gemma3:4b`

```bash
# Option A: background service
brew services start ollama

# Option B: foreground (run in its own terminal)
# ollama serve

ollama pull gemma3:4b
```

### 4.3 Install Web App Dependencies

From `webapp/`:

```bash
npm install
```

### 4.4 Set Up the Python Voice & RAG Sidecar

```bash
cd local-voice
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 4.5 Download the English Piper TTS Voice

```bash
mkdir -p models
curl -L -o models/en_US-lessac-medium.onnx \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
curl -L -o models/en_US-lessac-medium.onnx.json \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json"
cd ..
```

### 4.6 Build the Offline RAG Index

From `webapp/`:

```bash
local-voice/.venv/bin/python scripts/ingest_rag.py
```

### 4.7 Run Vorsha on macOS

Open 3 terminals from `webapp/` (skip Terminal 1 if `brew services start ollama` is active):

```bash
# Terminal 1
ollama serve

# Terminal 2
cd local-voice && source .venv/bin/activate
uvicorn server:app --host 127.0.0.1 --port 8001

# Terminal 3
npm run dev
```

Open **http://localhost:3000**.

---

## 5. Linux Setup (Ubuntu/Debian, Fedora, Arch)

### 5.1 Install Prerequisites

**Ubuntu / Debian:**

```bash
sudo apt update
sudo apt install -y curl ffmpeg python3.12 python3.12-venv python3-pip
# Node.js 20 LTS (or install via nvm)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

**Fedora:**

```bash
sudo dnf install -y curl ffmpeg python3.12 nodejs
```

**Arch Linux:**

```bash
sudo pacman -S --needed curl ffmpeg python nodejs npm
```

*(If your distro ships Python 3.13+, install Python 3.12 via `pyenv` or `uv` for full PyTorch/`faster-whisper` wheel compatibility.)*

### 5.2 Install Ollama & Pull `gemma3:4b`

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull gemma3:4b
```

*(On systemd systems, Ollama usually starts automatically as a service. Check with `systemctl status ollama`.)*

### 5.3 Install Web App Dependencies

From `webapp/`:

```bash
npm install
```

### 5.4 Set Up the Python Voice & RAG Sidecar

```bash
cd local-voice
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 5.5 Download the English Piper TTS Voice

```bash
mkdir -p models
curl -L -o models/en_US-lessac-medium.onnx \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx"
curl -L -o models/en_US-lessac-medium.onnx.json \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/lessac/medium/en_US-lessac-medium.onnx.json"
cd ..
```

### 5.6 Build the Offline RAG Index

From `webapp/`:

```bash
local-voice/.venv/bin/python scripts/ingest_rag.py
```

### 5.7 Run Vorsha on Linux

Open 3 terminals from `webapp/` (skip Terminal 1 if Ollama's systemd service is already running):

```bash
# Terminal 1
ollama serve

# Terminal 2
cd local-voice && source .venv/bin/activate
uvicorn server:app --host 127.0.0.1 --port 8001

# Terminal 3
npm run dev
```

Open **http://localhost:3000**.

---

## 6. Verify Everything Works

1. Check the combined health endpoint:
   ```bash
   curl http://localhost:3000/api/health
   ```
   Expected response (note `sttReady` and `ttsBnReady` flip to `true` after first voice use):
   ```json
   {
     "ollamaOk": true,
     "ollamaModel": "gemma3:4b",
     "ollamaHasModel": true,
     "voiceSidecarOk": true,
     "ragChunks": 379,
     "sttReady": false,
     "ttsBnReady": false,
     "ttsEnReady": true
   }
   ```
2. Sign up / log in at `http://localhost:3000/auth/login` — you should land directly on `/chats`.
3. Ask a Bangla or English question (e.g., `নতুন NID কার্ডের জন্য কী কী কাগজ লাগবে?` or `How do I apply for e-Mutation?`) and verify formatted Markdown output + clickable orange RAG source pills.
4. Click the microphone icon to open `/chats?view=voice`, allow mic access, speak, and pause (or click **Send**). Wait for the first-time Hugging Face model downloads (`faster-whisper` `turbo` and `facebook/mms-tts-ben`) to finish.

> **Speed tip:** In **Settings**, choosing **বাংলা (Bengali)** or **English** instead of **Bilingual** skips Whisper's language-detection pass and nearly halves CPU transcription latency.

---

## Troubleshooting

| Symptom | Cause & Fix |
|---|---|
| `Errno 10048` / `address already in use` on `8001` or `11434` | Another `uvicorn` or `ollama serve` instance is already running. Stop the duplicate or use `Start Vorsha Local.bat` (which checks ports first). |
| `Model "gemma3:4b" is not installed in Ollama yet` | Run `ollama pull gemma3:4b` (on Windows check `$env:LOCALAPPDATA\Programs\Ollama\ollama.exe`). |
| `English Piper model not found` (`503` on English TTS) | Verify both `en_US-lessac-medium.onnx` (~63 MB) and `.onnx.json` exist inside `local-voice/models/`. |
| First chat reply has no RAG sources | Wait for sidecar startup warmup (`intfloat/multilingual-e5-small`) to finish, and confirm `data/rag/chunks.sqlite` exists (`ragChunks > 0` in `/api/health`). |
| `pip install` fails on Python 3.13 / 3.14 / 3.15 | Recreate `.venv` using **Python 3.11 or 3.12**. |
| `Invalid API key` from Supabase | Use the legacy `anon` JWT key (`eyJ...`) in `.env.local` instead of `sb_publishable_...`. |
| `Email signups are disabled` / `permission denied for table profiles` | Enable **Email** provider in Supabase Auth and re-run `others/supabse/schema.sql` in SQL Editor. |
| Browser microphone blocked | Allow microphone access for `http://localhost:3000` (use `localhost`, not a plain HTTP LAN IP — browsers require HTTPS or `localhost` for `getUserMedia`). |
| Production build check | Run `npm run build` from `webapp/` (`next build` outputs cleanly to `.next/`). |

---

## Optional: Swapping Models

Set these environment variables before starting `uvicorn` (or in `.env.local` for Ollama):

- `LOCAL_OLLAMA_MODEL=qwen2.5:3b` — lighter alternative if RAM/VRAM is tight
- `WHISPER_MODEL=small` — faster English STT (note: `turbo` is recommended for Bangla script accuracy)
- `PIPER_EN_MODEL=/path/to/voice.onnx` — custom Piper English voice
- `MMS_BEN_MODEL=facebook/mms-tts-ben` — alternate Hugging Face VITS Bengali model
