@echo off
title Vorsha Local Launcher
cd /d "%~dp0"

echo ============================================================
echo   Vorsha - Local RAG + Real-Time Voice Assistant Launcher
echo ============================================================
echo.

netstat -ano | findstr ":11434 " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
  echo [OK] Ollama is already running on http://127.0.0.1:11434.
) else (
  where ollama >nul 2>nul
  if %errorlevel% equ 0 (
    echo [OK] Starting Ollama server...
    start "Ollama (gemma3:4b)" cmd /k "ollama serve"
  ) else if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" (
    echo [OK] Starting Ollama server...
    start "Ollama (gemma3:4b)" cmd /k ""%LOCALAPPDATA%\Programs\Ollama\ollama.exe" serve"
  ) else (
    echo [WARN] Ollama is not installed or not in PATH.
    echo        Install with: winget install Ollama.Ollama
    echo        Then run:     ollama pull gemma3:4b
  )
)

netstat -ano | findstr ":8001 " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
  echo [OK] Local Voice ^& RAG Sidecar is already running on http://127.0.0.1:8001.
) else if exist "local-voice\.venv\Scripts\python.exe" (
  if not exist "data\rag\chunks.sqlite" (
    echo [OK] Building offline RAG index from others\rag ...
    "local-voice\.venv\Scripts\python.exe" scripts\ingest_rag.py
  )
  echo [OK] Starting Local Voice ^& RAG Sidecar on http://127.0.0.1:8001 ...
  start "Vorsha Voice & RAG Sidecar" cmd /k "cd /d "%~dp0local-voice" && .venv\Scripts\python.exe -m uvicorn server:app --host 127.0.0.1 --port 8001"
) else (
  echo [WARN] local-voice\.venv not found.
  echo        See local-voice\README.md to set up Python 3.12 venv.
)

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
  echo [OK] Next.js dev server is already running on http://localhost:3000.
) else (
  echo [OK] Starting Next.js dev server on http://localhost:3000 ...
  start "Vorsha Web App" cmd /k "npm run dev"
)
