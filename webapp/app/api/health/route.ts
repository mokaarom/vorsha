import { NextResponse } from 'next/server';
import type { HealthStatus } from '@/lib/types';

export const runtime = 'nodejs';

const OLLAMA_URL = (process.env.LOCAL_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const OLLAMA_MODEL = process.env.LOCAL_OLLAMA_MODEL || 'gemma3:4b';
const VOICE_URL = (process.env.LOCAL_VOICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

async function fetchWithTimeout(url: string, ms = 1500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  let ollamaOk = false;
  let ollamaHasModel = false;
  let voiceSidecarOk = false;
  let ragChunks = 0;
  let sttReady = false;
  let ttsBnReady = false;
  let ttsEnReady = false;

  try {
    const r = await fetchWithTimeout(`${OLLAMA_URL}/api/tags`);
    if (r.ok) {
      ollamaOk = true;
      const data = await r.json();
      const names: string[] = Array.isArray(data?.models)
        ? data.models.map((m: { name?: string }) => m.name || '')
        : [];
      const baseName = OLLAMA_MODEL.split(':')[0];
      ollamaHasModel = names.some((n) => n === OLLAMA_MODEL || n.startsWith(`${baseName}:`));
    }
  } catch {
    // Ollama offline
  }

  try {
    const r = await fetchWithTimeout(`${VOICE_URL}/health`);
    if (r.ok) {
      voiceSidecarOk = true;
      const data = await r.json();
      ragChunks = Number(data?.rag_chunks || 0);
      sttReady = Boolean(data?.stt_ready);
      ttsBnReady = Boolean(data?.tts_bn_ready);
      ttsEnReady = Boolean(data?.tts_en_ready);
    }
  } catch {
    // Voice sidecar offline
  }

  const status: HealthStatus = {
    ollamaOk,
    ollamaModel: OLLAMA_MODEL,
    ollamaHasModel,
    voiceSidecarOk,
    ragChunks,
    sttReady,
    ttsBnReady,
    ttsEnReady,
  };

  return NextResponse.json(status);
}
