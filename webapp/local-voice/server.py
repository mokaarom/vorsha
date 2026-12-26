"""Vorsha Local Offline RAG + Real-Time Voice Sidecar (127.0.0.1:8001).

Runs ALL audio & embedding models on CPU so Ollama (gemma3:4b) owns the
6 GB Intel Arc A380 GPU without VRAM contention:
  - RAG:   data/rag/chunks.sqlite (hybrid FTS5 + multilingual-e5-small vectors)
  - STT:   faster-whisper (small/base, int8, CPU)
  - TTS BN: facebook/mms-tts-ben (VITS, CPU, fast real-time Bangla)
  - TTS EN: piper-tts (en_US-lessac-medium.onnx, CPU, sub-second English)

Run:
    uvicorn server:app --host 127.0.0.1 --port 8001
"""

from __future__ import annotations

import io
import os
import re
import sqlite3
import subprocess
import tempfile
import threading
import time
import unicodedata
from pathlib import Path
from typing import Any

import numpy as np
import requests
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

APP_ROOT = Path(__file__).resolve().parents[1]
RAG_DB = Path(os.environ.get("LOCAL_RAG_DB", str(APP_ROOT / "data" / "rag" / "chunks.sqlite")))
if not RAG_DB.is_absolute():
    RAG_DB = (APP_ROOT / RAG_DB).resolve()

OLLAMA_URL = os.environ.get("LOCAL_OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.environ.get("LOCAL_OLLAMA_MODEL", "gemma3:4b")
WHISPER_MODEL_NAME = os.environ.get("WHISPER_MODEL", "turbo")
MMS_BEN_MODEL = os.environ.get("MMS_BEN_MODEL", "facebook/mms-tts-ben")
PIPER_EN_MODEL = Path(
    os.environ.get("PIPER_EN_MODEL", str(Path(__file__).parent / "models" / "en_US-lessac-medium.onnx"))
)

app = FastAPI(title="Vorsha Local Voice & RAG Sidecar", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# ------------------------------------------------------------------ lazy state

_lock = threading.Lock()
_embed_model: Any = None
_embed_model_name: str = ""
_whisper_model: Any = None
_mms_bn: tuple[Any, Any] | None = None
_piper_en: Any = None
_rag_cache: dict[str, Any] = {"mtime": 0.0, "rows": [], "matrix": None, "embed_model": ""}

_BANGLA_RE = re.compile(r"[\u0980-\u09FF]")
_STOP_WORDS = {
    "the", "is", "are", "was", "were", "a", "an", "in", "on", "of", "to", "for", "and", "or",
    "how", "what", "do", "does", "can", "i", "my", "me", "please", "with", "about",
    "apply", "application", "process", "procedure", "guide", "bangladesh", "need", "required",
    "কি", "কী", "করে", "হবে", "লাগবে", "জন্য", "এর", "ও", "এবং", "আমার", "আমি", "দাও", "বলো", "দিন",
    "আবেদন", "প্রক্রিয়া", "প্রক্রিয়া", "পদ্ধতি", "নিয়ম", "নিয়ম", "কাগজ", "কাগজপত্র",
}


def has_bangla(text: str) -> bool:
    return bool(_BANGLA_RE.search(text))


_BN_NUKTA_FOLD = str.maketrans({
    "\u09df": "\u09af\u09bc",  # য় -> য়
    "\u09dc": "\u09a1\u09bc",  # ড় -> ড়
    "\u09dd": "\u09a2\u09bc",  # ঢ় -> ঢ়
})


def normalize_text(text: str) -> str:
    text = unicodedata.normalize("NFC", text or "").translate(_BN_NUKTA_FOLD)
    return re.sub(r"\s+", " ", text).strip()


_BN_TERM_MAP: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"\be-?passport\b", re.I), "ই-পাসপোর্ট"),
    (re.compile(r"\be-?tin\b", re.I), "ই-টিন"),
    (re.compile(r"\be-?return\b", re.I), "ই-রিটার্ন"),
    (re.compile(r"\be-?mutation\b", re.I), "ই-মিউটেশন"),
    (re.compile(r"\bsmart\s+nid\b", re.I), "স্মার্ট এনআইডি"),
    (re.compile(r"\bnid\b", re.I), "এনআইডি"),
    (re.compile(r"\bbrta\b", re.I), "বিআরটিএ"),
    (re.compile(r"\bbrc\b", re.I), "বিআরসি"),
    (re.compile(r"\bvat\b", re.I), "ভ্যাট"),
    (re.compile(r"\bbin\b", re.I), "বিন"),
    (re.compile(r"\btin\b", re.I), "টিন"),
    (re.compile(r"\bgd\b", re.I), "জিডি"),
    (re.compile(r"\bssc\b", re.I), "এসএসসি"),
    (re.compile(r"\bhsc\b", re.I), "এইচএসসি"),
    (re.compile(r"\bsms\b", re.I), "এসএমএস"),
    (re.compile(r"\bpdf\b", re.I), "পিডিএফ"),
    (re.compile(r"\botp\b", re.I), "ওটিপি"),
    (re.compile(r"\bqr\b", re.I), "কিউআর"),
    (re.compile(r"\brjsc\b", re.I), "আরজেএসসি"),
    (re.compile(r"\bdncc\b", re.I), "ডিএনসিসি"),
    (re.compile(r"\bdscc\b", re.I), "ডিএসসিসি"),
    (re.compile(r"\bdpdc\b", re.I), "ডিপিডিসি"),
    (re.compile(r"\bdesco\b", re.I), "ডেসকো"),
    (re.compile(r"\bai\b", re.I), "এআই"),
    (re.compile(r"\bpassport\b", re.I), "পাসপোর্ট"),
]


def _trim_at_sentence(text: str, max_chars: int = 560) -> str:
    if len(text) <= max_chars:
        return text
    chunk = text[:max_chars]
    last_end = max(chunk.rfind("।"), chunk.rfind("."), chunk.rfind("?"), chunk.rfind("!"))
    if last_end >= 120:
        return chunk[: last_end + 1].strip()
    last_space = chunk.rfind(" ")
    return chunk[:last_space].strip() if last_space > 0 else chunk.strip()


def clean_for_speech(text: str, lang: str = "bn") -> str:
    text = re.sub(r"```[\s\S]*?```", " ", text)
    text = re.sub(r"\[(\d+)\]", "", text)
    text = re.sub(r"\(\s*(?:https?://|www\.)[^)]*\)", "", text)
    text = re.sub(r"https?://\S+|www\.\S+", "", text)
    # Strip bare domains inside parentheses like (services.nidw.gov.bd)
    text = re.sub(r"\(\s*[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+(?:/[^\s)]*)?\s*\)", "", text)
    text = re.sub(r"\b[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+\.(?:gov|bd|com|org|net)(?:/\S*)?", "", text, flags=re.I)
    text = re.sub(r"[*_`#>|~•]+", " ", text)
    text = re.sub(r"\s+", " ", text).strip()

    if lang == "bn":
        for pat, bn_val in _BN_TERM_MAP:
            text = pat.sub(bn_val, text)
        # Keep Bengali script, ASCII digits (convert fine), punctuation MMS handles, and whitespace
        text = re.sub(r"[A-Za-z]+", " ", text)
        text = re.sub(r"\(\s*\)", " ", text)
        text = re.sub(r"\s+([।,.!?])", r"\1", text)
        text = re.sub(r"\s+", " ", text).strip()

    return _trim_at_sentence(text, 560)


# ------------------------------------------------------------------ RAG loader

def _load_rag_index() -> dict[str, Any]:
    if not RAG_DB.exists():
        return {"mtime": 0.0, "rows": [], "matrix": None, "embed_model": ""}
    mtime = RAG_DB.stat().st_mtime
    if _rag_cache["mtime"] == mtime and _rag_cache["rows"]:
        return _rag_cache

    conn = sqlite3.connect(str(RAG_DB))
    try:
        meta = dict(conn.execute("SELECT key, value FROM meta").fetchall())
        raw_rows = conn.execute(
            "SELECT id, title, section, source_file, page, content, embedding FROM chunks"
        ).fetchall()
    finally:
        conn.close()

    rows = []
    vectors = []
    all_have_vecs = bool(raw_rows)
    for row_id, title, section, source_file, page, content, blob in raw_rows:
        rows.append(
            {
                "id": int(row_id),
                "title": title,
                "section": section or "",
                "sourceFile": source_file,
                "page": page,
                "content": content,
            }
        )
        if blob is not None:
            vectors.append(np.frombuffer(blob, dtype=np.float32))
        else:
            all_have_vecs = False

    matrix = np.vstack(vectors).astype(np.float32) if all_have_vecs and vectors else None
    if matrix is not None:
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        matrix = matrix / norms

    _rag_cache.update(
        {
            "mtime": mtime,
            "rows": rows,
            "matrix": matrix,
            "embed_model": meta.get("embed_model", ""),
        }
    )
    return _rag_cache


def _get_embed_model(model_name: str):
    global _embed_model, _embed_model_name
    if _embed_model is not None and _embed_model_name == model_name:
        return _embed_model
    with _lock:
        if _embed_model is None or _embed_model_name != model_name:
            from sentence_transformers import SentenceTransformer

            _embed_model = SentenceTransformer(model_name, device="cpu")
            _embed_model_name = model_name
    return _embed_model


def _tok_match(tok: str, text: str) -> bool:
    if tok in text:
        return True
    if len(tok) >= 4:
        for suf in ("ের", "তে", "কে", "র", "ে", "য়", "য়"):
            if tok.endswith(suf) and len(tok) - len(suf) >= 3 and tok[: -len(suf)] in text:
                return True
    return False


def _lexical_scores(query: str, rows: list[dict[str, Any]]) -> np.ndarray:
    scores = np.zeros(len(rows), dtype=np.float32)
    q_norm = normalize_text(query).lower()
    raw_tokens = [t for t in re.split(r"[\s,.;:!?।()\[\]/\-]+", q_norm) if len(t) >= 2 and t not in _STOP_WORDS]
    if not raw_tokens:
        raw_tokens = [t for t in q_norm.split() if len(t) >= 2]
    if not raw_tokens or not rows:
        return scores

    # Also run FTS5 when possible
    fts_hits: dict[int, float] = {}
    if RAG_DB.exists():
        safe_terms = [re.sub(r'["\'\*\^:]', "", t) for t in raw_tokens[:8]]
        safe_terms = [t for t in safe_terms if t]
        if safe_terms:
            fts_query = " OR ".join(f'"{t}"' for t in safe_terms)
            try:
                conn = sqlite3.connect(str(RAG_DB))
                try:
                    found = conn.execute(
                        "SELECT rowid, bm25(chunks_fts) FROM chunks_fts WHERE chunks_fts MATCH ? LIMIT 40",
                        (fts_query,),
                    ).fetchall()
                    for rid, bm25 in found:
                        # bm25 returns negative numbers where lower is better
                        fts_hits[int(rid)] = max(0.0, -float(bm25))
                finally:
                    conn.close()
            except sqlite3.Error:
                pass

    max_fts = max(fts_hits.values()) if fts_hits else 1.0
    bigrams = [f"{raw_tokens[i]} {raw_tokens[i + 1]}" for i in range(len(raw_tokens) - 1)]
    has_new_intent = any(t in q_norm for t in ("নতুন", "new"))
    has_corr_intent = any(t in q_norm for t in ("সংশোধন", "রি ইস্যু", "রি-ইস্যু", "হারানো", "পরিবর্তন", "correct", "reissue", "lost"))

    for idx, row in enumerate(rows):
        title_lower = normalize_text(row["title"]).lower()
        section_lower = normalize_text(row["section"]).lower()
        haystack = f"{title_lower} {section_lower} {normalize_text(row['content']).lower()}"
        overlap = sum(1 for tok in raw_tokens if _tok_match(tok, haystack)) / max(1, len(raw_tokens))
        title_hits = sum(1 for tok in raw_tokens if _tok_match(tok, title_lower))
        section_hits = sum(1 for tok in raw_tokens if _tok_match(tok, section_lower))
        title_boost = 0.34 * (title_hits / max(1, len(raw_tokens)))
        section_boost = 0.22 * (section_hits / max(1, len(raw_tokens)))
        if any(bg in title_lower for bg in bigrams) or any(bg in section_lower for bg in bigrams):
            title_boost += 0.10

        intent_adj = 0.0
        title_is_corr = any(w in title_lower for w in ("সংশোধন", "রি ইস্যু", "রি-ইস্যু", "correction", "reissue"))
        title_is_new = any(w in title_lower for w in ("নতুন", "new")) and not title_is_corr
        if has_new_intent and not has_corr_intent:
            if title_is_new:
                intent_adj += 0.14
            elif title_is_corr:
                intent_adj -= 0.16
        elif has_corr_intent and not has_new_intent:
            if title_is_corr:
                intent_adj += 0.14
            elif title_is_new:
                intent_adj -= 0.14

        fts_norm = fts_hits.get(row["id"], 0.0) / max_fts if max_fts > 0 else 0.0
        raw_score = 0.35 * overlap + 0.25 * fts_norm + title_boost + section_boost + intent_adj
        scores[idx] = max(0.0, min(1.0, raw_score))
    return scores


# ------------------------------------------------------------------ STT & TTS

def _get_whisper():
    global _whisper_model
    if _whisper_model is not None:
        return _whisper_model
    with _lock:
        if _whisper_model is None:
            from faster_whisper import WhisperModel

            _whisper_model = WhisperModel(WHISPER_MODEL_NAME, device="cpu", compute_type="int8")
    return _whisper_model


def _get_mms_bn():
    global _mms_bn
    if _mms_bn is not None:
        return _mms_bn
    with _lock:
        if _mms_bn is None:
            from transformers import AutoTokenizer, VitsModel

            tok = AutoTokenizer.from_pretrained(MMS_BEN_MODEL)
            model = VitsModel.from_pretrained(MMS_BEN_MODEL)
            model.eval()
            _mms_bn = (tok, model)
    return _mms_bn


def _get_piper_en():
    global _piper_en
    if _piper_en is not None:
        return _piper_en
    if not PIPER_EN_MODEL.exists():
        raise HTTPException(
            status_code=503,
            detail=f"English Piper model not found at {PIPER_EN_MODEL}. Download en_US-lessac-medium.onnx & .json there.",
        )
    with _lock:
        if _piper_en is None:
            from piper import PiperVoice

            _piper_en = PiperVoice.load(str(PIPER_EN_MODEL))
    return _piper_en


def _synthesize_wav(text: str, language: str) -> bytes:
    import soundfile as sf

    lang = "bn" if (language == "bn" or (language != "en" and has_bangla(text))) else "en"
    clean = clean_for_speech(text, lang)
    if not clean:
        raise HTTPException(status_code=400, detail="No speakable text provided.")

    if lang == "bn":
        import torch

        tok, model = _get_mms_bn()
        inputs = tok(clean, return_tensors="pt")
        with torch.no_grad():
            waveform = model(**inputs).waveform
        audio = waveform.squeeze().cpu().numpy().astype(np.float32)
        sr = int(model.config.sampling_rate)
        buf = io.BytesIO()
        sf.write(buf, audio, sr, format="WAV", subtype="PCM_16")
        return buf.getvalue()

    # English via Piper
    import wave

    voice = _get_piper_en()
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        if hasattr(voice, "synthesize_wav"):
            voice.synthesize_wav(clean, wf)
        else:
            voice.synthesize(clean, wf)
    return buf.getvalue()


def _check_ollama() -> tuple[bool, list[str]]:
    try:
        r = requests.get(f"{OLLAMA_URL}/api/tags", timeout=1.5)
        if not r.ok:
            return False, []
        models = [m.get("name", "") for m in r.json().get("models", [])]
        return True, models
    except Exception:
        return False, []


# ------------------------------------------------------------------ Schemas & routes

class RagRequest(BaseModel):
    query: str
    top_k: int = 4


class TtsRequest(BaseModel):
    text: str
    language: str | None = None


@app.on_event("startup")
def _warmup_rag_background():
    def _warm():
        try:
            rag = _load_rag_index()
            if rag["embed_model"]:
                _get_embed_model(rag["embed_model"])
        except Exception:
            pass

    threading.Thread(target=_warm, daemon=True).start()


@app.get("/health")
def health():
    rag = _load_rag_index()
    ollama_ok, ollama_models = _check_ollama()
    has_target = any(m == OLLAMA_MODEL or m.startswith(f"{OLLAMA_MODEL.split(':')[0]}:") for m in ollama_models)
    return {
        "ok": True,
        "rag_chunks": len(rag["rows"]),
        "embeddings_ready": rag["matrix"] is not None,
        "embed_model": rag["embed_model"],
        "stt_ready": _whisper_model is not None,
        "whisper_model": WHISPER_MODEL_NAME,
        "tts_bn_ready": _mms_bn is not None,
        "tts_en_ready": _piper_en is not None or PIPER_EN_MODEL.exists(),
        "ollama_ok": ollama_ok,
        "ollama_model": OLLAMA_MODEL,
        "ollama_has_model": has_target,
    }


_GREETING_RE = re.compile(
    r"^(?:hi|hello|hey|yo|salam|salaam|assalamu\s*alaikum|assalamualaikum|good\s+(?:morning|afternoon|evening)|thanks|thank\s+you|bye|হ্যালো|হাই|সালাম|আসসালামু\s*আলাইকুম|নমস্কার|কেমন\s*আছেন|ধন্যবাদ|শুভ\s*(?:সকাল|দুপুর|সন্ধ্যা))[\s!?.।,]*$",
    re.I,
)


def is_pure_greeting(text: str) -> bool:
    t = normalize_text(text)
    if not t or len(t.split()) > 5:
        return False
    return bool(_GREETING_RE.match(t))


@app.post("/rag")
def rag_search(req: RagRequest):
    query = normalize_text(req.query)
    if not query or is_pure_greeting(query):
        return {"sources": []}

    rag = _load_rag_index()
    rows = rag["rows"]
    if not rows:
        return {"sources": []}

    top_k = max(1, min(int(req.top_k or 4), 10))
    lex = _lexical_scores(query, rows)

    if rag["matrix"] is not None and rag["embed_model"]:
        try:
            model = _get_embed_model(rag["embed_model"])
            prefix = "query: " if "e5" in rag["embed_model"].lower() else ""
            q_vec = np.asarray(
                model.encode([f"{prefix}{query}"], normalize_embeddings=True)[0],
                dtype=np.float32,
            )
            vec_scores = np.clip(rag["matrix"] @ q_vec, 0.0, 1.0)
            combined = 0.65 * vec_scores + 0.35 * lex
        except Exception:
            combined = lex
    else:
        combined = lex

    top_indices = np.argsort(-combined)[:top_k]
    sources = []
    for idx in top_indices:
        score = float(combined[idx])
        if score < 0.28:
            continue
        r = rows[int(idx)]
        sources.append(
            {
                "id": r["id"],
                "title": r["title"],
                "section": r["section"],
                "sourceFile": r["sourceFile"],
                "page": r["page"],
                "excerpt": r["content"][:900],
                "score": round(score, 4),
            }
        )
    return {"sources": sources}


@app.post("/stt")
async def stt(file: UploadFile = File(...), language: str | None = Form(None)):
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty audio upload.")

    t0 = time.perf_counter()
    suffix = Path(file.filename or "audio.wav").suffix.lower() or ".wav"
    with tempfile.TemporaryDirectory() as tmp:
        in_path = Path(tmp) / f"in{suffix}"
        wav_path = Path(tmp) / "out.wav"
        in_path.write_bytes(raw)

        import soundfile as sf

        audio_np: np.ndarray | None = None
        if suffix == ".wav":
            try:
                data, sr = sf.read(str(in_path), dtype="float32", always_2d=False)
                if data.ndim > 1:
                    data = data.mean(axis=1)
                if sr != 16000 and len(data) > 1:
                    new_len = max(1, int(round(len(data) * 16000 / sr)))
                    data = np.interp(
                        np.linspace(0, len(data) - 1, new_len),
                        np.arange(len(data)),
                        data,
                    ).astype(np.float32)
                audio_np = data
            except Exception:
                audio_np = None

        if audio_np is None:
            proc = subprocess.run(
                ["ffmpeg", "-y", "-i", str(in_path), "-ar", "16000", "-ac", "1", "-f", "wav", str(wav_path)],
                capture_output=True,
                text=True,
                timeout=30,
            )
            if proc.returncode != 0 or not wav_path.exists():
                raise HTTPException(status_code=400, detail=f"ffmpeg audio decode failed: {proc.stderr[-200:]}")
            data, _sr = sf.read(str(wav_path), dtype="float32", always_2d=False)
            if data.ndim > 1:
                data = data.mean(axis=1)
            audio_np = data

        model = _get_whisper()
        lang_hint = language if language in ("bn", "en") else None
        if lang_hint is None and hasattr(model, "detect_language"):
            try:
                _lang, _prob, all_probs = model.detect_language(audio_np)
                prob_map = dict(all_probs)
                p_bn = float(prob_map.get("bn", 0.0))
                p_en = float(prob_map.get("en", 0.0))
                lang_hint = "en" if p_en > p_bn and p_en >= 0.35 else "bn"
            except Exception:
                lang_hint = "bn"

        segments, info = model.transcribe(
            audio_np,
            language=lang_hint,
            vad_filter=True,
            beam_size=1,
            temperature=0.0,
            condition_on_previous_text=False,
        )
        text = " ".join(
            s.text.strip()
            for s in segments
            if s.text.strip() and getattr(s, "no_speech_prob", 0.0) < 0.75
        ).strip()

    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    return {
        "text": text,
        "language": getattr(info, "language", lang_hint or ("bn" if has_bangla(text) else "en")),
        "duration_ms": elapsed_ms,
    }


@app.post("/tts")
def tts(req: TtsRequest):
    lang = (req.language or ("bn" if has_bangla(req.text) else "en")).lower()
    if lang not in ("bn", "en"):
        lang = "bn" if has_bangla(req.text) else "en"
    try:
        wav_bytes = _synthesize_wav(req.text, lang)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"TTS failed ({lang}): {exc}") from exc
    return Response(content=wav_bytes, media_type="audio/wav", headers={"X-TTS-Language": lang})
