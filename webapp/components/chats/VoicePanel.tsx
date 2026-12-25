'use client';

import React, { useState, useEffect, useRef } from 'react';
import VoiceBars from '@/components/VoiceBars';
import MaterialIcon from '@/components/MaterialIcon';

interface VoicePanelProps {
  onClose?: () => void;
}

const DEMO_CAPTIONS = [
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদনের জন্য প্রথমে services.nidw.gov.bd পোর্টালে অনলাইন ফরম পূরণ করুন...',
  'প্রয়োজনীয় কাগজপত্র হিসেবে জন্ম নিবন্ধন সনদ, পিতা-মাতার NID ও ঠিকানার প্রমাণপত্র সাথে রাখুন...',
  'আবেদন শেষে নির্ধারিত তারিখে উপজেলা বা থানা নির্বাচন অফিসে উপস্থিত হয়ে বায়োমেট্রিক প্রদান করুন।',
];

const VOICE_SOURCES = [
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
];

export default function VoicePanel({ onClose }: VoicePanelProps) {
  const [isListening, setIsListening] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [captionIndex, setCaptionIndex] = useState(0);
  const [micLevel, setMicLevel] = useState<number | undefined>(undefined);
  const [micBands, setMicBands] = useState<number[] | undefined>(undefined);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCaptionIndex((prev) => (prev + 1) % DEMO_CAPTIONS.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [isPaused]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const sourcesScrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0 });

  const statusMessage = isPaused
    ? 'Listening Paused'
    : isListening
      ? 'Vorsha is listening...'
      : 'Vorsha is Idle';

  useEffect(() => {
    let active = true;
    const startMic = async () => {
      try {
        if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioContextRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        analyserRef.current = analyser;
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateLevel = () => {
          if (!active) return;
          if (!analyserRef.current || isPaused || !isListening) {
            setMicLevel(undefined);
            setMicBands(undefined);
            animFrameRef.current = requestAnimationFrame(updateLevel);
            return;
          }
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) sum += dataArray[i];
          const normalized = Math.min(1, sum / bufferLength / 65);
          setMicLevel(normalized > 0.03 ? normalized : undefined);

          const bandCount = 7;
          const usableBins = Math.min(bufferLength, 56);
          const binSize = Math.max(1, Math.floor(usableBins / bandCount));
          const bands: number[] = [];
          for (let b = 0; b < bandCount; b++) {
            let bandSum = 0;
            for (let j = 0; j < binSize; j++) {
              bandSum += dataArray[b * binSize + j] || 0;
            }
            bands.push(Math.min(1, bandSum / binSize / 140));
          }
          setMicBands(normalized > 0.03 ? bands : undefined);
          animFrameRef.current = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      } catch {
        // Fallback to ambient VoiceBars animation
      }
    };

    startMic();
    return () => {
      active = false;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioContextRef.current?.close().catch(() => {});
    };
  }, [isPaused, isListening]);

  return (
    <main className="flex w-full flex-1 flex-col items-center justify-between px-4 py-4 sm:px-6">
      <div />

      <div className="flex w-full min-w-0 flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute h-44 w-44 rounded-full bg-[#ff5e00]/10 blur-2xl transition-all duration-700 ${
              isListening && !isPaused ? 'scale-110 opacity-100 animate-pulse' : 'scale-90 opacity-30'
            }`}
          />
          <div
            className={`relative transition-transform duration-500 ${
              isListening && !isPaused ? 'scale-100' : 'scale-95 opacity-80'
            }`}
          >
            <VoiceBars
              listening={isListening}
              paused={isPaused}
              level={micLevel}
              levels={micBands}
            />
          </div>
        </div>

        <p className="mt-6 text-xs font-medium text-neutral-400">
          {isPaused ? 'Listening Paused' : 'Vorsha is speaking...'}
        </p>
        <div className="mt-3 w-full max-w-lg px-2">
          <p
            key={captionIndex}
            className="font-[family-name:var(--font-bangla)] text-sm sm:text-lg font-light leading-relaxed text-neutral-600 break-words animate-[fadeSlideUp_0.3s_ease-out]"
          >
            {DEMO_CAPTIONS[captionIndex]}
          </p>
        </div>

        {/* Horizontal Minimal Capsule Sources with Side Fades */}
        <div className="mt-5 w-full max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
            Sources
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
              {VOICE_SOURCES.map((label, idx) => (
                <a
                  key={idx}
                  href="https://services.nidw.gov.bd/"
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-[#ff5e00] px-3.5 py-1.5 text-[11px] font-medium text-white shadow-2xs whitespace-nowrap hover:bg-[#ea5300] transition-colors"
                >
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 text-[9px] font-semibold text-white">
                    {idx + 1}
                  </span>
                  <span className="max-w-[220px] truncate">{label}</span>
                  <span className="text-white/80 group-hover:text-white transition-colors">
                    ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex w-full items-center justify-end">
        <button
          type="button"
          onClick={() => (onClose ? onClose() : setIsPaused((prev) => !prev))}
          aria-label="Pause and return to chat"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-800 shadow-xs hover:bg-neutral-50 transition-colors cursor-pointer"
        >
          <MaterialIcon name="pause" size={20} />
        </button>
      </div>
    </main>
  );
}
