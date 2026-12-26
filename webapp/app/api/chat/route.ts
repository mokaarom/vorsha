import { NextRequest, NextResponse } from 'next/server';
import { retrieveContext } from '@/lib/local-rag';
import type { ChatAttachment, LanguageMode, RagSource } from '@/lib/types';

export const runtime = 'nodejs';

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
}

const OLLAMA_URL = (process.env.LOCAL_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '');
const DEFAULT_MODEL = process.env.LOCAL_OLLAMA_MODEL || 'gemma3:4b';

function buildSystemPrompt(
  languageMode: LanguageMode,
  sources: RagSource[],
  attachments: ChatAttachment[],
  inputMode: 'text' | 'voice'
): string {
  const langRule =
    languageMode === 'bn'
      ? 'Always answer in clean, grammatically correct standard Bangla (বাংলা) with no stray foreign scripts or typos. Keep only official acronyms (NID, e-TIN, e-Passport, BRTA, DNCC, DSCC) in English.'
      : languageMode === 'en'
        ? 'Always answer in clear, concise English.'
        : 'Reply in the same language as the user’s latest message (clean standard Bangla with no stray foreign scripts if the user writes Bangla, English if English).';

  const contextBlocks = sources.map((s, idx) => {
    const loc = [s.section, s.page ? `Page ${s.page}` : ''].filter(Boolean).join(' · ');
    return `[${idx + 1}] ${s.title}${loc ? ` (${loc})` : ''}\n${s.excerpt}`;
  });

  const attachmentBlocks = attachments
    .filter((a) => a.extractedText && a.extractedText.trim())
    .map((a) => `[Attached: ${a.name}]\n${a.extractedText!.slice(0, 3000)}`);

  const styleRule =
    inputMode === 'voice'
      ? 'This is a live spoken voice conversation. Reply concisely in 2 to 4 natural spoken sentences. Do NOT use markdown bold (**), bullets, asterisks, headings, URLs, or bracketed citation numbers like [1] in your reply.'
      : [
          'Format your response cleanly in Markdown so it renders beautifully in the UI:',
          '- Begin with a brief, direct 1-2 sentence summary answer.',
          '- Group multi-part information under short ### section headings.',
          '- Use concise "- " bullet items or "1. " numbered steps with **Bold Label:** at the start of each item.',
          '- Separate paragraphs and sections with a blank line. Do NOT wrap whole paragraphs in **bold**.',
        ].join('\n');

  const sections = [
    'You are Vorsha, a helpful offline AI assistant for Bangladesh government citizen services and civic law.',
    langRule,
    styleRule,
    'For factual civic or legal questions (such as laws, rights, procedures, or criminal penalties), answer objectively and neutrally without lecturing or false refusals.',
    'Only cite excerpts that directly answer the user’s question. Ignore unrelated excerpts — never cite irrelevant articles, and NEVER invent helpline numbers, fees, portals, or legal sections not supported by the excerpts.',
  ];

  if (contextBlocks.length > 0) {
    sections.push(
      inputMode === 'voice'
        ? 'Use the local official guide excerpts below only if they are directly relevant to the question. If they do not cover the question, say so briefly and honestly.'
        : 'Use the local official guide excerpts below when they directly answer the question, citing them inline as [1], [2], etc. If none of the excerpts cover the question, say clearly that the local knowledge base does not contain this specific topic instead of forcing irrelevant citations.',
      `Local Knowledge Base Excerpts:\n\n${contextBlocks.join('\n\n')}`
    );
  } else {
    sections.push(
      'Note: No local RAG guide excerpts were matched for this query (either the local RAG sidecar/index is not running or the query is outside the indexed guides). Give brief general guidance and remind the user to verify on official Bangladesh government portals.'
    );
  }

  if (attachmentBlocks.length > 0) {
    sections.push(`User-Attached Documents:\n\n${attachmentBlocks.join('\n\n')}`);
  }

  return sections.join('\n\n');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMessages: IncomingMessage[] = Array.isArray(body?.messages) ? body.messages : [];
    const languageMode: LanguageMode =
      body?.languageMode === 'bn' || body?.languageMode === 'en' ? body.languageMode : 'bilingual';
    const inputMode: 'text' | 'voice' = body?.inputMode === 'voice' ? 'voice' : 'text';
    const attachments: ChatAttachment[] = Array.isArray(body?.attachments) ? body.attachments : [];
    const model: string = typeof body?.model === 'string' && body.model.trim() ? body.model.trim() : DEFAULT_MODEL;

    // Accept legacy single { prompt } shape too
    const messages: IncomingMessage[] =
      rawMessages.length > 0
        ? rawMessages
            .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
            .slice(-12)
        : typeof body?.prompt === 'string' && body.prompt.trim()
          ? [{ role: 'user', content: body.prompt.trim() }]
          : [];

    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser || !lastUser.content.trim()) {
      return NextResponse.json({ error: 'Message content is required.' }, { status: 400 });
    }

    const sources = await retrieveContext(lastUser.content, 4);
    const systemPrompt = buildSystemPrompt(languageMode, sources, attachments, inputMode);

    const ollamaPayload = {
      model,
      stream: false,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      options: {
        temperature: inputMode === 'voice' ? 0.2 : 0.15,
        top_p: 0.9,
        repeat_penalty: 1.08,
        num_ctx: 4096,
        num_predict: inputMode === 'voice' ? 260 : 1024,
      },
    };

    const res = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ollamaPayload),
      cache: 'no-store',
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      const hint =
        res.status === 404
          ? `Model "${model}" is not installed in Ollama yet. Run: ollama pull ${model}`
          : errText;
      return NextResponse.json({ error: hint }, { status: res.status });
    }

    const data = await res.json();
    const text = typeof data?.message?.content === 'string' ? data.message.content.trim() : '';

    return NextResponse.json({
      text: text || 'কোনো উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।',
      sources,
      model,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Local LLM connection failed';
    const isConnErr = /ECONNREFUSED|fetch failed/i.test(msg);
    return NextResponse.json(
      {
        error: isConnErr
          ? `Local Ollama server is not running at ${OLLAMA_URL}. Start Ollama and run: ollama pull ${DEFAULT_MODEL}`
          : msg,
      },
      { status: 503 }
    );
  }
}
