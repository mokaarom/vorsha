import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const VOICE_URL = (process.env.LOCAL_VOICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

export async function POST(req: NextRequest) {
  try {
    const { text, language } = await req.json();
    if (typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ error: 'Text is required for TTS.' }, { status: 400 });
    }

    const res = await fetch(`${VOICE_URL}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
      cache: 'no-store',
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(
        { error: data?.detail || data?.error || res.statusText },
        { status: res.status }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
        'X-TTS-Language': res.headers.get('X-TTS-Language') || '',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'TTS sidecar error';
    const isConnErr = /ECONNREFUSED|fetch failed/i.test(msg);
    return NextResponse.json(
      {
        error: isConnErr
          ? `Local voice sidecar is not running at ${VOICE_URL}. Run "Start Vorsha Local.bat".`
          : msg,
      },
      { status: 503 }
    );
  }
}
