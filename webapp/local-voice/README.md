# Vorsha Local Voice & Offline RAG Sidecar

Runs locally on `http://127.0.0.1:8001` with **all audio & embedding models on CPU** so `gemma3:4b` owns the 6 GB Intel Arc A380 GPU.

## One-time Setup (Windows)

1. **Install Python 3.12** (recommended — PyTorch / `faster-whisper` wheels target 3.11/3.12):
   ```powershell
   winget install Python.Python.3.12
   ```
2. **Install Ollama & pull `gemma3:4b`**:
   ```powershell
   winget install Ollama.Ollama
   ollama pull gemma3:4b
   ```
3. **Create the venv and install dependencies**:
   ```powershell
   cd local-voice
   py -3.12 -m venv .venv
   .venv\Scripts\activate
   pip install -r requirements.txt
   ```
4. **Download Piper English voice** (for sub-second English TTS):
   Download both files into `local-voice/models/`:
   - `en_US-lessac-medium.onnx`
   - `en_US-lessac-medium.onnx.json`
   From Hugging Face `rhasspy/piper-voices` (`en/en_US/lessac/medium/`).
   *(Bangla `facebook/mms-tts-ben` and `faster-whisper` `turbo` download automatically on first use. For macOS/Linux instructions, see [../SETUP.md](../SETUP.md).)*
5. **Index `others/rag` documents** (run from `webapp/`):
   ```powershell
   local-voice\.venv\Scripts\python.exe scripts\ingest_rag.py
   ```
   *(Pass `--no-embeddings` for an instant FTS5-only index.)*
6. **Start everything**: double-click `Start Vorsha Local.bat` in `webapp/`.
