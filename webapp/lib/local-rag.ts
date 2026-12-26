import type { RagSource } from './types';

const VOICE_URL = (process.env.LOCAL_VOICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

export async function retrieveContext(query: string, topK = 4): Promise<RagSource[]> {
  if (!query.trim()) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    const res = await fetch(`${VOICE_URL}/rag`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, top_k: topK }),
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.sources) ? (data.sources as RagSource[]) : [];
  } catch {
    return [];
  }
}
