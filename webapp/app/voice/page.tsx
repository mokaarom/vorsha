'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';
import VoiceBars from '@/components/VoiceBars';
import MaterialIcon from '@/components/MaterialIcon';

const RECENT_CHATS = [
  {
    id: '0',
    title: 'ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স...',
    prompt: 'ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স করতে কী কী কাগজ লাগবে?',
  },
  {
    id: 'report',
    title: 'ছবি দেখে কর্তৃপক্ষকে অভিযোগ প্রেরণ...',
    prompt: 'এই ছবিটি দেখে সংশ্লিষ্ট কর্তৃপক্ষের কাছে তথ্য পাঠিয়ে দিন।',
  },
  {
    id: 'mutation',
    title: 'জমির নামজারি দলিল বিশ্লেষণ...',
    prompt: 'এই জমির নামজারি সংক্রান্ত আইনি চুক্তিপত্রটি সহজ ভাষায় বুঝিয়ে দিন।',
  },
  {
    id: '1',
    title: 'Smart NID card correction...',
    prompt: 'How do I check the status of my Smart NID card correction?',
  },
  {
    id: '2',
    title: 'e-Passport police verification...',
    prompt: 'Track my e-Passport application status and police verification online.',
  },
];

const VORSHA_STRANDS_COLORS = [
  '#ff4d00',
  '#ff7826',
  '#ffa000',
  '#ffffff',
  '#ffd199',
  '#ea580c',
  '#9a3412',
];

export default function VoicePage() {
  const router = useRouter();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setIsAvatarMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const [isListening, setIsListening] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [micLevel, setMicLevel] = useState<number | undefined>(undefined);
  const [micBands, setMicBands] = useState<number[] | undefined>(undefined);
  const [isThinking, setIsThinking] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const statusMessage = isThinking
    ? 'Vorsha is Thinking...'
    : isPaused
      ? 'Listening Paused'
      : isListening
        ? 'Vorsha is Listening'
        : 'Vorsha is Idle';

  const startMic = async () => {
    try {
      if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      audioContextRef.current = audioCtx;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateLevel = () => {
        if (!analyserRef.current || isPaused || !isListening) {
          setMicLevel(undefined);
          setMicBands(undefined);
          animFrameRef.current = requestAnimationFrame(updateLevel);
          return;
        }
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        const normalized = Math.min(1, avg / 65);
        setMicLevel(normalized > 0.03 ? normalized : undefined);

        // Compute 7 frequency bands for per-bar sound reactivity
        const bandCount = 7;
        const usableBins = Math.min(bufferLength, 56);
        const binSize = Math.max(1, Math.floor(usableBins / bandCount));
        const bands: number[] = [];
        for (let b = 0; b < bandCount; b++) {
          let bandSum = 0;
          for (let j = 0; j < binSize; j++) {
            bandSum += dataArray[b * binSize + j] || 0;
          }
          bands.push(Math.min(1, (bandSum / binSize) / 140));
        }
        setMicBands(bands);
        animFrameRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch {
      setMicLevel(undefined);
    }
  };

  const stopMic = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setMicLevel(undefined);
  };

  useEffect(() => {
    startMic();
    return () => {
      stopMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleVoice = () => {
    if (!isListening) {
      setIsListening(true);
      setIsPaused(false);
      startMic();
    } else {
      setIsListening(false);
      stopMic();
    }
  };

  const togglePause = () => {
    if (!isListening) {
      setIsListening(true);
      setIsPaused(false);
      startMic();
      return;
    }
    setIsPaused((prev) => !prev);
  };

  const handleSend = () => {
    setIsThinking(true);
    setTimeout(() => {
      setIsThinking(false);
    }, 1200);
  };

  return (
    <div className="flex h-screen h-[100dvh] w-full overflow-hidden bg-black text-white font-sans select-none">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* =====================================================================
          LEFT DARK SIDEBAR (Exact match to /home)
         ===================================================================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col justify-between bg-black px-3.5 py-4 transition-transform duration-200 md:static md:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Section */}
        <div className="flex flex-col gap-4">
          {/* Brand Row */}
          <div className="flex items-center justify-between px-1.5">
            <Link href="/" className="flex items-center">
              <Image
                src="/assets/logo/workdmark-color.svg"
                alt="Vorsha"
                width={140}
                height={38}
                className="h-8 w-auto brightness-0 invert"
                priority
              />
            </Link>
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer md:hidden"
              aria-label="Close sidebar"
            >
              <MaterialIcon name="close" size={18} />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            type="button"
            onClick={() => router.push('/chats')}
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-medium text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <MaterialIcon name="add" size={18} className="text-neutral-300" />
              <span>New chat</span>
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
              ⌘ N
            </span>
          </button>

          {/* Primary Nav */}
          <nav className="flex flex-col gap-1">
            <Link
              href="/chat"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <MaterialIcon name="search" size={18} className="text-neutral-400" />
              <span>Search chat</span>
            </Link>
            <Link
              href="/chat"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <MaterialIcon name="groups" size={18} className="text-neutral-400" />
              <span>Services</span>
            </Link>
          </nav>

          {/* Recent Chats */}
          <div className="mt-2 flex flex-col gap-1.5">
            <span className="px-3 text-[11px] font-medium text-neutral-500">
              Recent
            </span>
            {RECENT_CHATS.map((chat) => (
              <button
                key={chat.id}
                type="button"
                onClick={() => router.push(`/voice?prompt=${encodeURIComponent(chat.prompt)}`)}
                className="w-full truncate rounded-lg px-3 py-2 text-left text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
              >
                {chat.title}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Section */}
        <div className="flex flex-col gap-3">
          {/* Subscription Callout Card */}
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black p-4">
            <div className="pointer-events-none absolute inset-0 z-0">
              <ShaderGradientCanvas
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                }}
                pointerEvents="none"
                pixelDensity={1}
                fov={45}
              >
                <ShaderGradient
                  control="props"
                  animate="on"
                  brightness={1.2}
                  cAzimuthAngle={180}
                  cDistance={3.6}
                  cPolarAngle={90}
                  cameraZoom={1}
                  color1="#ff5005"
                  color2="#db8a3d"
                  color3="#e1a04a"
                  envPreset="city"
                  grain="on"
                  lightType="3d"
                  positionX={-1.4}
                  positionY={0}
                  positionZ={0}
                  range="disabled"
                  rangeEnd={40}
                  rangeStart={0}
                  reflection={0.1}
                  rotationX={0}
                  rotationY={10}
                  rotationZ={50}
                  shader="defaults"
                  type="plane"
                  uAmplitude={1}
                  uDensity={1.3}
                  uFrequency={5.5}
                  uSpeed={0.4}
                  uStrength={4}
                  uTime={0}
                  wireframe={false}
                />
              </ShaderGradientCanvas>
            </div>

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white">
                  Plus plan
                </p>
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                  7 days left
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/85">
                Unlimited chats &amp; priority access.
              </p>

              <button
                type="button"
                onClick={() => router.push('/upgrade')}
                className="mt-3 flex w-full items-center justify-center rounded-xl bg-white py-2 text-xs font-semibold text-black hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </div>

          {/* Footer Links & User Avatar */}
          <div className="flex flex-col gap-1 border-t border-white/[0.08] pt-2">
            <Link
              href="/chats"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <MaterialIcon name="help_outline" size={16} className="text-neutral-400" />
              <span>Help Center</span>
            </Link>

            <div className="relative" ref={avatarMenuRef}>
              <button
                type="button"
                onClick={() => setIsAvatarMenuOpen((prev) => !prev)}
                aria-expanded={isAvatarMenuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/15">
                  <Image
                    src="/assets/avatar/muntasir.png"
                    alt="Muntasir"
                    width={32}
                    height={32}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">Muntasir</p>
                  <p className="truncate text-[10px] text-neutral-400">Plus plan</p>
                </div>
                <MaterialIcon name="expand_more" size={16} className="text-neutral-400" />
              </button>

              {isAvatarMenuOpen && (
                <div
                  role="menu"
                  className="absolute bottom-full left-0 mb-2 w-full rounded-xl border border-white/10 bg-[#161616] p-1.5 text-white shadow-xl z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="person" size={16} className="text-neutral-400" />
                    <span>Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="auto_awesome" size={16} className="text-neutral-400" />
                    <span>Personalization</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      router.push('/upgrade');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-orange-400 hover:bg-orange-500/10 transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="credit_card" size={16} className="text-orange-400" />
                    <span>Upgrade</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      router.push('/settings');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="settings" size={16} className="text-neutral-400" />
                    <span>Settings</span>
                  </button>

                  <div className="my-1 border-t border-white/[0.08]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAvatarMenuOpen(false);
                      router.push('/auth/login');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <MaterialIcon name="arrow_back" size={16} className="text-red-400" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          RIGHT MAIN WHITE PANEL
         ===================================================================== */}
      <div className="flex flex-1 flex-col p-0 md:p-2.5 md:pl-0 min-w-0">
        <div className="flex flex-1 flex-col justify-between overflow-hidden bg-white text-black border-8 border-black md:border-0 rounded-2xl shadow-sm">
          {/* Top Bar */}
          <header className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 md:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <MaterialIcon name="apps" size={20} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                <span>Vorsha 1.0</span>
                <MaterialIcon name="expand_more" size={18} className="text-neutral-500" />
              </button>
            </div>
          </header>

          {/* Center Dynamic Voice Bars & Transcription */}
          <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6">
            <VoiceBars
              listening={isListening}
              paused={isPaused}
              level={micLevel}
              levels={micBands}
            />

            <div className="mt-8 flex max-w-lg flex-col items-center text-center">
              <p className="text-xs font-medium text-neutral-400">
                {isPaused ? 'Listening paused' : 'Vorsha is listening...'}
              </p>
              <p className="mt-3 text-xl sm:text-2xl font-medium leading-snug tracking-tight text-neutral-900">
                How do I apply for a new Smart NID card{' '}
                <span className="text-neutral-400">
                  or correct my voter information?
                </span>
              </p>
            </div>
          </main>

          {/* Bottom Controls: Single play/pause button in bottom right without bg and border */}
          <footer className="flex w-full items-center justify-end px-6 pb-6 pt-2 sm:px-8 sm:pb-8 shrink-0">
            <button
              type="button"
              onClick={togglePause}
              className="flex h-10 w-10 items-center justify-center bg-transparent text-neutral-700 hover:text-[#ff5e00] transition-colors active:scale-95 cursor-pointer"
              aria-label={isPaused ? 'Play' : 'Pause'}
            >
              <MaterialIcon
                name={isPaused ? 'play_arrow' : 'pause'}
                size={26}
              />
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
