import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const VOICE_URL = (process.env.LOCAL_VOICE_URL || 'http://127.0.0.1:8001').replace(/\/$/, '');

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'Audio file is required.' }, { status: 400 });
    }

    const outgoing = new FormData();
    outgoing.append('file', file, (file as File).name || 'recording.webm');
    const lang = formData.get('language');
    if (typeof lang === 'string' && (lang === 'bn' || lang === 'en')) {
      outgoing.append('language', lang);
    }

    const res = await fetch(`${VOICE_URL}/stt`, {
      method: 'POST',
      body: outgoing,
      cache: 'no-store',
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.detail || data?.error || res.statusText },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'STT sidecar error';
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
