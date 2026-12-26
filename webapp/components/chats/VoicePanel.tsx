'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import VoiceBars from '@/components/VoiceBars';
import MaterialIcon from '@/components/MaterialIcon';
import type { ChatMessage, LanguageMode, RagSource } from '@/lib/types';

type VoiceState = 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'paused' | 'error';

interface VoicePanelProps {
  onClose?: () => void;
  languageMode?: LanguageMode;
  history?: ChatMessage[];
  onVoiceTurn?: (turn: {
    userText: string;
    assistantText: string;
    sources: RagSource[];
    audioUrl?: string;
  }) => void;
}

const TARGET_SAMPLE_RATE = 16000;
const SILENCE_RMS_THRESHOLD = 0.02;
const SILENCE_HOLD_MS = 1350;
const MIN_RECORD_MS = 650;
const MAX_RECORD_MS = 25000;

function stripForCaption(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[(\d+)\]/g, '')
    .replace(/[*_`#>|~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function encodeWav16k(chunks: Float32Array[], inputSampleRate: number): Blob {
  let totalLength = 0;
  for (const chunk of chunks) totalLength += chunk.length;

  const merged = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  let samples = merged;
  if (inputSampleRate !== TARGET_SAMPLE_RATE && totalLength > 0) {
    const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
    const outLength = Math.max(1, Math.floor(totalLength / ratio));
    samples = new Float32Array(outLength);
    for (let i = 0; i < outLength; i++) {
      const start = Math.floor(i * ratio);
      const end = Math.min(totalLength, Math.floor((i + 1) * ratio));
      let sum = 0;
      const count = Math.max(1, end - start);
      for (let j = start; j < end; j++) sum += merged[j];
      samples[i] = sum / count;
    }
  }

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeAscii = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let writePos = 44;
  for (let i = 0; i < samples.length; i++, writePos += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(writePos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export default function VoicePanel({
  onClose,
  languageMode = 'bilingual',
  history = [],
  onVoiceTurn,
}: VoicePanelProps) {
  const [voiceState, setVoiceState] = useState<VoiceState>('listening');
  const [transcript, setTranscript] = useState('');
  const [caption, setCaption] = useState('');
  const [spokenProgress, setSpokenProgress] = useState(1);
  const [sources, setSources] = useState<RagSource[]>([]);
  const [errorText, setErrorText] = useState('');
  const [ttsNotice, setTtsNotice] = useState('');
  const [heardSpeechUi, setHeardSpeechUi] = useState(false);
  const [level, setLevel] = useState<number | undefined>(undefined);
  const [bands, setBands] = useState<number[] | undefined>(undefined);
  const [activeSource, setActiveSource] = useState<RagSource | null>(null);

  const isBn = languageMode === 'bn';

  const mountedRef = useRef(true);
  const sessionIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const silentGainRef = useRef<GainNode | null>(null);
  const finalizeCaptureRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);
  const playbackResolveRef = useRef<(() => void) | null>(null);
  const sourcesScrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0 });
  const historyRef = useRef<ChatMessage[]>(history);
  const startListeningRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  const cleanupMediaAndAnalyser = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (silentGainRef.current) {
      try {
        silentGainRef.current.disconnect();
      } catch {
        // ignore
      }
      silentGainRef.current = null;
    }
    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    audioCtxRef.current = null;
    finalizeCaptureRef.current = null;
    setLevel(undefined);
    setBands(undefined);
    setHeardSpeechUi(false);
  }, []);

  const stopPlayback = useCallback(() => {
    if (playbackRef.current) {
      playbackRef.current.onended = null;
      playbackRef.current.onerror = null;
      playbackRef.current.ontimeupdate = null;
      playbackRef.current.pause();
      playbackRef.current.src = '';
      playbackRef.current = null;
    }
    if (playbackResolveRef.current) {
      const resolve = playbackResolveRef.current;
      playbackResolveRef.current = null;
      resolve();
    }
  }, []);

  const stopEverything = useCallback(() => {
    sessionIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    cleanupMediaAndAnalyser();
    stopPlayback();
  }, [cleanupMediaAndAnalyser, stopPlayback]);

  const driveBarsFromAnalyser = useCallback((analyser: AnalyserNode) => {
    const bufferLength = analyser.frequencyBinCount;
    const freqData = new Uint8Array(bufferLength);
    const loop = () => {
      if (!mountedRef.current) return;
      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < bufferLength; i++) sum += freqData[i];
      const normalized = Math.min(1, sum / bufferLength / 65);
      setLevel(normalized > 0.03 ? normalized : undefined);

      const bandCount = 7;
      const usableBins = Math.min(bufferLength, 56);
      const binSize = Math.max(1, Math.floor(usableBins / bandCount));
      const nextBands: number[] = [];
      for (let b = 0; b < bandCount; b++) {
        let bandSum = 0;
        for (let j = 0; j < binSize; j++) {
          bandSum += freqData[b * binSize + j] || 0;
        }
        nextBands.push(Math.min(1, bandSum / binSize / 140));
      }
      setBands(normalized > 0.03 ? nextBands : undefined);
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  }, []);

  const processAudioBlob = useCallback(
    async (wavBlob: Blob) => {
      if (!mountedRef.current) return;
      // Valid 16 kHz mono WAV shorter than ~0.25s is too short to transcribe
      if (wavBlob.size < 8000) {
        startListeningRef.current();
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        setVoiceState('transcribing');
        setErrorText('');
        setTtsNotice('');

        const form = new FormData();
        form.append('file', wavBlob, 'recording.wav');
        if (languageMode === 'bn' || languageMode === 'en') {
          form.append('language', languageMode);
        }

        const sttRes = await fetch('/api/stt', {
          method: 'POST',
          body: form,
          signal: controller.signal,
        });
        const sttData = await sttRes.json().catch(() => ({}));
        if (!sttRes.ok) {
          throw new Error(sttData?.error || `STT failed (${sttRes.status})`);
        }

        const userText = typeof sttData?.text === 'string' ? sttData.text.trim() : '';
        if (!userText) {
          if (mountedRef.current && !controller.signal.aborted) {
            startListeningRef.current();
          }
          return;
        }

        setTranscript(userText);
        setVoiceState('thinking');

        const chatRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [
              ...historyRef.current.slice(-8).map((m) => ({ role: m.role, content: m.content })),
              { role: 'user', content: userText },
            ],
            languageMode,
            inputMode: 'voice',
          }),
          signal: controller.signal,
        });
        const chatData = await chatRes.json().catch(() => ({}));
        if (!chatRes.ok) {
          throw new Error(chatData?.error || `LLM failed (${chatRes.status})`);
        }

        const assistantText = typeof chatData?.text === 'string' ? chatData.text.trim() : '';
        const foundSources: RagSource[] = Array.isArray(chatData?.sources) ? chatData.sources : [];
        setCaption(stripForCaption(assistantText));
        setSpokenProgress(0);
        setSources(foundSources);

        // Request real-time local TTS (MMS-TTS-Ben for Bangla, Piper for English)
        let audioUrl: string | undefined;
        try {
          setVoiceState('speaking');
          const ttsRes = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: assistantText,
              language: /[\u0980-\u09FF]/.test(assistantText) ? 'bn' : 'en',
            }),
            signal: controller.signal,
          });
          if (ttsRes.ok) {
            const wavReply = await ttsRes.blob();
            audioUrl = URL.createObjectURL(wavReply);
          } else {
            const ttsErr = await ttsRes.json().catch(() => ({}));
            if (mountedRef.current) {
              setTtsNotice(ttsErr?.error || `TTS unavailable (${ttsRes.status})`);
            }
          }
        } catch (ttsEx) {
          if ((ttsEx as Error)?.name !== 'AbortError' && mountedRef.current) {
            setTtsNotice('Audio playback skipped (local TTS unreachable).');
          }
        }

        onVoiceTurn?.({
          userText,
          assistantText,
          sources: foundSources,
          audioUrl,
        });

        if (!mountedRef.current || controller.signal.aborted) return;

        if (audioUrl) {
          const audio = new Audio(audioUrl);
          playbackRef.current = audio;

          // Sync live word-by-word caption reveal with audio playback progress
          audio.ontimeupdate = () => {
            if (!mountedRef.current) return;
            if (audio.duration > 0 && Number.isFinite(audio.duration)) {
              setSpokenProgress(Math.min(1, Math.max(0.05, audio.currentTime / audio.duration)));
            }
          };

          // Drive VoiceBars from playing TTS audio
          try {
            const AudioCtx =
              window.AudioContext ||
              (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AudioCtx();
            audioCtxRef.current = ctx;
            if (ctx.state === 'suspended') {
              await ctx.resume().catch(() => {});
            }
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            const srcNode = ctx.createMediaElementSource(audio);
            srcNode.connect(analyser);
            analyser.connect(ctx.destination);
            driveBarsFromAnalyser(analyser);
          } catch {
            // fallback ambient bars
          }

          await new Promise<void>((resolve) => {
            playbackResolveRef.current = resolve;
            audio.onended = () => {
              setSpokenProgress(1);
              playbackResolveRef.current = null;
              resolve();
            };
            audio.onerror = () => {
              setSpokenProgress(1);
              playbackResolveRef.current = null;
              resolve();
            };
            audio.play().catch(() => {
              setSpokenProgress(1);
              playbackResolveRef.current = null;
              resolve();
            });
          });

          cleanupMediaAndAnalyser();
          stopPlayback();
        } else {
          // No audio generated: reveal full AI transcript immediately
          setSpokenProgress(1);
          await new Promise((r) => setTimeout(r, 2500));
        }

        if (mountedRef.current && !controller.signal.aborted) {
          startListeningRef.current();
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError' || !mountedRef.current) return;
        setVoiceState('error');
        setErrorText(err instanceof Error ? err.message : 'Local voice pipeline error.');
      }
    },
    [cleanupMediaAndAnalyser, driveBarsFromAnalyser, languageMode, onVoiceTurn, stopPlayback]
  );

  const startListening = useCallback(async () => {
    const mySession = ++sessionIdRef.current;
    cleanupMediaAndAnalyser();
    stopPlayback();
    setErrorText('');
    setVoiceState('listening');

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceState('error');
      setErrorText(
        isBn
          ? 'মাইক্রোফোন অ্যাক্সেস পাওয়া যায়নি।'
          : 'Microphone API not available in this browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current || sessionIdRef.current !== mySession) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }
      if (!mountedRef.current || sessionIdRef.current !== mySession) {
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
        return;
      }

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const srcNode = ctx.createMediaStreamSource(stream);
      srcNode.connect(analyser);

      // Isolated per-session PCM capture (immune to React Strict Mode double-mount & WebM corruption)
      const pcmChunks: Float32Array[] = [];
      let ended = false;
      const inputRate = ctx.sampleRate || 48000;

      const processor = ctx.createScriptProcessor(4096, 1, 1);
      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      processor.onaudioprocess = (ev) => {
        if (ended || sessionIdRef.current !== mySession) return;
        const ch = ev.inputBuffer.getChannelData(0);
        pcmChunks.push(new Float32Array(ch));
      };

      srcNode.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);
      processorRef.current = processor;
      silentGainRef.current = silentGain;

      const finalize = () => {
        if (ended || sessionIdRef.current !== mySession) return;
        ended = true;
        const captured = pcmChunks.slice();
        pcmChunks.length = 0;
        cleanupMediaAndAnalyser();
        const wavBlob = encodeWav16k(captured, inputRate);
        processAudioBlob(wavBlob);
      };
      finalizeCaptureRef.current = finalize;

      // Combined bar animation + RMS Voice Activity Detection
      const bufferLength = analyser.frequencyBinCount;
      const freqData = new Uint8Array(bufferLength);
      const timeData = new Uint8Array(bufferLength);
      const startedAt = performance.now();
      let heardSpeech = false;
      let silenceSince: number | null = null;

      const tick = () => {
        if (ended || !mountedRef.current || sessionIdRef.current !== mySession) {
          return;
        }
        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) sum += freqData[i];
        const normalized = Math.min(1, sum / bufferLength / 65);
        setLevel(normalized > 0.03 ? normalized : undefined);

        const bandCount = 7;
        const usableBins = Math.min(bufferLength, 56);
        const binSize = Math.max(1, Math.floor(usableBins / bandCount));
        const nextBands: number[] = [];
        for (let b = 0; b < bandCount; b++) {
          let bandSum = 0;
          for (let j = 0; j < binSize; j++) {
            bandSum += freqData[b * binSize + j] || 0;
          }
          nextBands.push(Math.min(1, bandSum / binSize / 140));
        }
        setBands(normalized > 0.03 ? nextBands : undefined);

        // Compute RMS energy for auto-endpointing
        let sqSum = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sqSum += v * v;
        }
        const rms = Math.sqrt(sqSum / timeData.length);
        const now = performance.now();

        if (rms > SILENCE_RMS_THRESHOLD) {
          if (!heardSpeech) {
            heardSpeech = true;
            setHeardSpeechUi(true);
          }
          silenceSince = null;
        } else if (heardSpeech && now - startedAt > MIN_RECORD_MS) {
          if (silenceSince === null) silenceSince = now;
          else if (now - silenceSince >= SILENCE_HOLD_MS) {
            finalize();
            return;
          }
        }

        if (now - startedAt >= MAX_RECORD_MS) {
          finalize();
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      if (!mountedRef.current || sessionIdRef.current !== mySession) return;
      setVoiceState('error');
      setErrorText(
        isBn
          ? 'মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন চালু করুন।'
          : 'Microphone permission denied. Please allow microphone access.'
      );
    }
  }, [cleanupMediaAndAnalyser, isBn, processAudioBlob, stopPlayback]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  useEffect(() => {
    mountedRef.current = true;
    startListening();
    return () => {
      mountedRef.current = false;
      stopEverything();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleManualSend = () => {
    finalizeCaptureRef.current?.();
  };

  const handleInterruptAndListen = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    cleanupMediaAndAnalyser();
    stopPlayback();
    startListeningRef.current();
  };

  const handlePauseAndClose = () => {
    stopEverything();
    setVoiceState('paused');
    onClose?.();
  };

  const statusLabel =
    voiceState === 'listening'
      ? heardSpeechUi
        ? isBn
          ? 'কথা শোনা যাচ্ছে...'
          : 'Hearing speech...'
        : isBn
          ? 'ভরসা শুনছে...'
          : 'Vorsha is listening...'
      : voiceState === 'transcribing'
        ? isBn
          ? 'কথা রূপান্তর হচ্ছে...'
          : 'Transcribing speech...'
        : voiceState === 'thinking'
          ? isBn
            ? 'উত্তর তৈরি হচ্ছে (gemma3:4b)...'
            : 'Thinking (gemma3:4b)...'
          : voiceState === 'speaking'
            ? isBn
              ? 'ভরসা বলছে...'
              : 'Vorsha is speaking...'
            : voiceState === 'error'
              ? isBn
                ? 'লোকাল ভয়েস ইঞ্জিন পাওয়া যায়নি'
                : 'Local voice engine unavailable'
              : isBn
                ? 'বিরতি'
                : 'Listening paused';

  const isActiveBars =
    voiceState === 'listening' || voiceState === 'speaking' || voiceState === 'thinking';

  const captionWords = caption ? caption.split(' ') : [];
  const revealedCount =
    spokenProgress >= 1
      ? captionWords.length
      : Math.max(1, Math.ceil(captionWords.length * spokenProgress));

  return (
    <main className="flex w-full flex-1 flex-col items-center justify-between px-4 py-4 sm:px-6 min-h-0">
      <div />

      <div className="flex w-full min-w-0 flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute h-44 w-44 rounded-full bg-[#ff5e00]/10 blur-2xl transition-all duration-700 ${
              isActiveBars ? 'scale-110 opacity-100 animate-pulse' : 'scale-90 opacity-30'
            }`}
          />
          <div
            className={`relative transition-transform duration-500 ${
              isActiveBars ? 'scale-100' : 'scale-95 opacity-80'
            }`}
          >
            <VoiceBars
              listening={isActiveBars}
              paused={voiceState === 'paused' || voiceState === 'error'}
              level={level}
              levels={bands}
            />
          </div>
        </div>

        <p className="mt-6 text-xs font-medium text-neutral-400">{statusLabel}</p>

        {transcript && (
          <p className="mt-2 max-w-lg px-2 text-xs text-neutral-500 break-words">
            “{transcript}”
          </p>
        )}

        <div className="mt-3 w-full max-w-xl px-2">
          {errorText ? (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-red-600 break-words">{errorText}</p>
              <button
                type="button"
                onClick={() => startListening()}
                className="rounded-full bg-[#ff5e00] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#ea5300] transition-colors cursor-pointer"
              >
                {isBn ? 'আবার চেষ্টা করুন' : 'Retry'}
              </button>
            </div>
          ) : captionWords.length > 0 ? (
            <p
              key={caption}
              className="font-sans text-base sm:text-xl font-normal leading-relaxed break-words animate-[fadeSlideUp_0.3s_ease-out]"
            >
              <span className="text-neutral-900">
                {captionWords.slice(0, revealedCount).join(' ')}
              </span>
              {revealedCount < captionWords.length && (
                <span className="text-neutral-300">
                  {' '}
                  {captionWords.slice(revealedCount).join(' ')}
                </span>
              )}
            </p>
          ) : (
            <p className="font-sans text-sm sm:text-base font-normal leading-relaxed text-neutral-400 break-words">
              {isBn
                ? 'বাংলা বা ইংরেজিতে যেকোনো সরকারি সেবা সম্পর্কে বলুন...'
                : 'Speak in Bangla or English about any government service...'}
            </p>
          )}
          {ttsNotice && !errorText && (
            <p className="mt-2 text-[11px] text-amber-600 break-words">{ttsNotice}</p>
          )}
        </div>

        {/* Real RAG Source Capsules */}
        {sources.length > 0 && (
          <div className="mt-5 w-full max-w-xl">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
              {isBn ? 'তথ্যসূত্র' : 'Sources'}
            </p>
            <div className="relative w-full">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white via-white/85 to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white via-white/85 to-transparent" />
              <div
                ref={sourcesScrollRef}
                onMouseDown={(e) => {
                  const el = sourcesScrollRef.current;
                  if (!el) return;
                  dragStateRef.current = {
                    isDown: true,
                    startX: e.pageX - el.offsetLeft,
                    scrollLeft: el.scrollLeft,
                  };
                }}
                onMouseMove={(e) => {
                  const el = sourcesScrollRef.current;
                  if (!el || !dragStateRef.current.isDown) return;
                  e.preventDefault();
                  const x = e.pageX - el.offsetLeft;
                  el.scrollLeft = dragStateRef.current.scrollLeft - (x - dragStateRef.current.startX);
                }}
                onMouseUp={() => {
                  dragStateRef.current.isDown = false;
                }}
                onMouseLeave={() => {
                  dragStateRef.current.isDown = false;
                }}
                className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 px-4 pb-1 cursor-grab active:cursor-grabbing select-none"
              >
                {sources.map((src, idx) => (
                  <button
                    key={`${src.id}-${idx}`}
                    type="button"
                    onClick={() => setActiveSource(src)}
                    className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-[#ff5e00] px-3.5 py-1.5 text-[11px] font-medium text-white shadow-2xs whitespace-nowrap hover:bg-[#ea5300] transition-colors cursor-pointer"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 text-[9px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[220px] truncate">{src.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex w-full items-center justify-end gap-2.5">
        {voiceState === 'speaking' && (
          <button
            type="button"
            onClick={handleInterruptAndListen}
            aria-label={isBn ? 'থামিয়ে আবার বলুন' : 'Interrupt and speak'}
            className="flex h-11 items-center gap-1.5 rounded-full bg-[#ff5e00] px-4 text-xs font-medium text-white shadow-xs hover:bg-[#ea5300] transition-colors cursor-pointer"
          >
            <MaterialIcon name="mic" size={16} />
            <span>{isBn ? 'আবার বলুন' : 'Speak'}</span>
          </button>
        )}
        {voiceState === 'listening' && (
          <button
            type="button"
            onClick={handleManualSend}
            aria-label={isBn ? 'এখন পাঠান' : 'Send speech now'}
            className="flex h-11 items-center gap-1.5 rounded-full bg-[#ff5e00] px-4 text-xs font-medium text-white shadow-xs hover:bg-[#ea5300] transition-colors cursor-pointer"
          >
            <MaterialIcon name="arrow_upward" size={16} />
            <span>{isBn ? 'পাঠান' : 'Send'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handlePauseAndClose}
          aria-label="Pause and return to chat"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-800 shadow-xs hover:bg-neutral-50 transition-colors cursor-pointer"
        >
          <MaterialIcon name="pause" size={20} />
        </button>
      </div>

      {activeSource && (
        <div
          onClick={() => setActiveSource(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 text-left"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-neutral-950">{activeSource.title}</h3>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  {[
                    activeSource.sourceFile,
                    activeSource.section,
                    activeSource.page ? `Page ${activeSource.page}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                aria-label="Close source"
                className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>
            <div className="mt-4 max-h-64 overflow-y-auto no-scrollbar rounded-2xl border border-orange-200/70 bg-orange-50/40 p-4 text-xs leading-relaxed text-neutral-700 whitespace-pre-wrap">
              {activeSource.excerpt}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
