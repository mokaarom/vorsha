"""Offline RAG ingestion script for Vorsha.

Parses all .docx guides and Bangladesh Constitution.pdf in others/rag/,
chunks them cleanly along Bangla/English paragraph and sentence boundaries,
builds an SQLite FTS5 index, and optionally stores multilingual embeddings
(intfloat/multilingual-e5-small on CPU) in data/rag/chunks.sqlite.

Usage:
    python scripts/ingest_rag.py
    python scripts/ingest_rag.py --no-embeddings   # fast lexical FTS5-only index
"""

from __future__ import annotations

import argparse
import re
import sqlite3
import sys
import unicodedata
from pathlib import Path
from typing import Iterator

ROOT = Path(__file__).resolve().parents[1]
RAG_DIR = ROOT / "others" / "rag"
DEFAULT_DB = ROOT / "data" / "rag" / "chunks.sqlite"
EMBED_MODEL = "intfloat/multilingual-e5-small"
MAX_CHUNK_CHARS = 1200
OVERLAP_CHARS = 180


def normalize_text(text: str) -> str:
    text = unicodedata.normalize("NFC", text or "")
    text = text.replace("\u00a0", " ").replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def clean_title(filename: str) -> str:
    stem = Path(filename).stem
    stem = re.sub(r"^\d+_", "", stem)
    cleaned = re.sub(r"_+", " ", stem).strip()
    return cleaned or stem


def split_into_chunks(text: str, max_chars: int = MAX_CHUNK_CHARS, overlap: int = OVERLAP_CHARS) -> list[str]:
    text = normalize_text(text)
    if not text:
        return []
    if len(text) <= max_chars:
        return [text]

    # Split on paragraphs first, then Bangla/English sentence endings
    units: list[str] = []
    for para in text.split("\n\n"):
        para = para.strip()
        if not para:
            continue
        if len(para) <= max_chars:
            units.append(para)
        else:
            sentences = re.split(r"(?<=[।.!?])\s+", para)
            for s in sentences:
                s = s.strip()
                if s:
                    units.append(s)

    chunks: list[str] = []
    current = ""
    for unit in units:
        if not current:
            current = unit
        elif len(current) + len(unit) + 2 <= max_chars:
            current = f"{current}\n{unit}"
        else:
            chunks.append(current)
            tail = current[-overlap:] if overlap > 0 and len(current) > overlap else ""
            # Avoid starting overlap mid-word
            if tail and " " in tail:
                tail = tail[tail.find(" ") + 1 :]
            current = f"{tail}\n{unit}".strip() if tail else unit
            while len(current) > max_chars:
                chunks.append(current[:max_chars])
                current = current[max_chars - overlap :].strip()
    if current:
        chunks.append(current)
    return chunks


def extract_docx(path: Path) -> Iterator[tuple[str, int | None, str]]:
    try:
        from docx import Document
    except ImportError as exc:
        raise RuntimeError("Missing python-docx. Install with: pip install python-docx") from exc

    doc = Document(str(path))
    current_section = ""
    buffer: list[str] = []

    def flush() -> Iterator[tuple[str, int | None, str]]:
        nonlocal buffer
        joined = "\n\n".join(buffer).strip()
        buffer = []
        for chunk in split_into_chunks(joined):
            yield current_section, None, chunk

    for para in doc.paragraphs:
        text = normalize_text(para.text)
        if not text:
            continue
        style_name = (para.style.name or "").lower() if para.style else ""
        if "heading" in style_name or "title" in style_name:
            yield from flush()
            current_section = text[:160]
        else:
            buffer.append(text)

    # Also capture tables (important for fee schedules / checklists in govt guides)
    for table in doc.tables:
        rows: list[str] = []
        for row in table.rows:
            cells = [normalize_text(c.text).replace("\n", " ") for c in row.cells]
            if any(cells):
                rows.append(" | ".join(cells))
        if rows:
            buffer.append("\n".join(rows))

    yield from flush()


def extract_pdf(path: Path) -> Iterator[tuple[str, int | None, str]]:
    try:
        import fitz  # pymupdf
    except ImportError as exc:
        raise RuntimeError("Missing pymupdf. Install with: pip install pymupdf") from exc

    with fitz.open(str(path)) as doc:
        for page_idx, page in enumerate(doc, start=1):
            text = normalize_text(page.get_text("text"))
            if not text:
                continue
            for chunk in split_into_chunks(text):
                yield f"Page {page_idx}", page_idx, chunk


def extract_plain(path: Path) -> Iterator[tuple[str, int | None, str]]:
    text = path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
    current_section = ""
    buffer: list[str] = []

    def flush() -> Iterator[tuple[str, int | None, str]]:
        nonlocal buffer
        joined = "\n\n".join(buffer).strip()
        buffer = []
        for chunk in split_into_chunks(joined):
            yield current_section, None, chunk

    for raw_line in text.split("\n"):
        line = normalize_text(raw_line)
        if not line:
            continue
        heading_match = re.match(r"^#{1,3}\s+(.+)$", line)
        if heading_match:
            yield from flush()
            current_section = heading_match.group(1)[:160]
        else:
            buffer.append(line)

    yield from flush()


def init_db(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    if db_path.exists():
        db_path.unlink()
    conn = sqlite3.connect(str(db_path))
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute(
        """
        CREATE TABLE chunks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            section TEXT DEFAULT '',
            source_file TEXT NOT NULL,
            page INTEGER,
            content TEXT NOT NULL,
            embedding BLOB
        )
        """
    )
    conn.execute(
        """
        CREATE VIRTUAL TABLE chunks_fts USING fts5(
            title,
            section,
            content,
            content='chunks',
            content_rowid='id',
            tokenize='unicode61 remove_diacritics 0'
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
        """
    )
    return conn


def main() -> int:
    parser = argparse.ArgumentParser(description="Ingest others/rag into local SQLite RAG index.")
    parser.add_argument("--rag-dir", type=Path, default=RAG_DIR)
    parser.add_argument("--db", type=Path, default=DEFAULT_DB)
    parser.add_argument("--embed-model", type=str, default=EMBED_MODEL)
    parser.add_argument("--no-embeddings", action="store_true")
    args = parser.parse_args()

    if not args.rag_dir.exists():
        print(f"[ERROR] RAG directory not found: {args.rag_dir}", file=sys.stderr)
        return 1

    files = sorted(
        p for p in args.rag_dir.rglob("*") if p.is_file() and p.suffix.lower() in {".docx", ".pdf", ".txt", ".md"}
    )
    if not files:
        print(f"[ERROR] No supported documents found in {args.rag_dir}", file=sys.stderr)
        return 1

    print(f"Found {len(files)} document(s) in {args.rag_dir}")
    records: list[tuple[str, str, str, int | None, str]] = []

    for f in files:
        title = clean_title(f.name)
        try:
            if f.suffix.lower() == ".docx":
                gen = extract_docx(f)
            elif f.suffix.lower() == ".pdf":
                gen = extract_pdf(f)
            else:
                gen = extract_plain(f)
            count = 0
            for section, page, content in gen:
                records.append((title, section, f.name, page, content))
                count += 1
            print(f"  + {f.name}: {count} chunk(s)")
        except Exception as exc:
            print(f"  ! Skipping {f.name}: {exc}", file=sys.stderr)

    if not records:
        print("[ERROR] No chunks extracted.", file=sys.stderr)
        return 1

    embeddings = None
    embed_model_used = ""
    if not args.no_embeddings:
        try:
            import numpy as np
            from sentence_transformers import SentenceTransformer

            print(f"\nLoading embedding model '{args.embed_model}' on CPU...")
            model = SentenceTransformer(args.embed_model, device="cpu")
            # multilingual-e5 models perform best with 'passage: ' prefix
            prefix = "passage: " if "e5" in args.embed_model.lower() else ""
            texts = [f"{prefix}{title} — {section}\n{content}" for title, section, _, _, content in records]
            vectors = model.encode(texts, batch_size=32, show_progress_bar=True, normalize_embeddings=True)
            embeddings = np.asarray(vectors, dtype=np.float32)
            embed_model_used = args.embed_model
        except Exception as exc:
            print(f"[WARN] Skipping embeddings ({exc}); continuing with FTS5 lexical index only.", file=sys.stderr)

    conn = init_db(args.db)
    try:
        for idx, (title, section, source_file, page, content) in enumerate(records):
            blob = embeddings[idx].tobytes() if embeddings is not None else None
            cur = conn.execute(
                "INSERT INTO chunks (title, section, source_file, page, content, embedding) VALUES (?, ?, ?, ?, ?, ?)",
                (title, section, source_file, page, content, blob),
            )
            rowid = cur.lastrowid
            conn.execute(
                "INSERT INTO chunks_fts (rowid, title, section, content) VALUES (?, ?, ?, ?)",
                (rowid, title, section, content),
            )

        conn.execute("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", ("embed_model", embed_model_used))
        conn.execute("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", ("chunk_count", str(len(records))))
        conn.execute("INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)", ("file_count", str(len(files))))
        conn.commit()
    finally:
        conn.close()

    print(
        f"\nDone! Wrote {len(records)} chunks from {len(files)} files to {args.db}"
        + (f" (embeddings: {embed_model_used})" if embed_model_used else " (FTS5 lexical only)")
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
