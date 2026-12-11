'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';
import MaterialIcon from '@/components/MaterialIcon';

const RECENT_CHATS = [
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

const FEATURE_CARDS = [
  {
    id: 'nid',
    icon: 'credit_card' as const,
    title: 'Smart NID & Identity',
    description: 'Apply for a new Smart NID card, track status, or correct voter information.',
    prompt: 'How do I apply for a new Smart NID card or correct my voter information in Bangladesh?',
  },
  {
    id: 'passport',
    icon: 'apps' as const,
    title: 'e-Passport & Travel',
    description: 'Track your e-Passport application status and police verification online.',
    prompt: 'How can I track my e-Passport application status and police verification online?',
  },
  {
    id: 'land',
    icon: 'dashboard' as const,
    title: 'Land & Tax Services',
    description: 'Search land Khatian, apply for e-Namjari, or file a zero e-TIN return.',
    prompt: 'Help me search my land Khatian and apply for e-Namjari mutation on the land portal.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleSubmit = (text?: string) => {
    const prompt = (text ?? query).trim();
    if (prompt) {
      router.push(`/voice?prompt=${encodeURIComponent(prompt)}`);
    } else {
      router.push('/voice');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex h-screen h-[100dvh] w-full overflow-hidden bg-black text-white font-sans">
      {/* Mobile Sidebar Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* =====================================================================
          LEFT DARK SIDEBAR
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
            onClick={() => handleSubmit('')}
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
                onClick={() => handleSubmit(chat.prompt)}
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
                onClick={() => router.push('/settings')}
                className="mt-3 flex w-full items-center justify-center rounded-xl bg-white py-2 text-xs font-semibold text-black hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </div>

          {/* Footer Links */}
          <div className="flex flex-col gap-0.5 border-t border-white/[0.08] pt-2">
            <Link
              href="/chat"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <MaterialIcon name="help_outline" size={16} className="text-neutral-400" />
              <span>Help Center</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* =====================================================================
          RIGHT MAIN WHITE PANEL
         ===================================================================== */}
      <div className="flex flex-1 flex-col p-0 md:p-2.5 md:pl-0 min-w-0">
        <div className="flex flex-1 flex-col justify-between overflow-y-auto bg-white text-black md:rounded-2xl shadow-sm">
          {/* Top Bar */}
          <header className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 md:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <MaterialIcon name="menu" size={20} />
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-200/60 transition-colors cursor-pointer"
              >
                <span>Vorsha 1.0</span>
                <MaterialIcon name="expand_more" size={18} className="text-neutral-500" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <MaterialIcon name="notifications" size={18} />
              </button>
              <Link
                href="/settings"
                className="relative h-9 w-9 overflow-hidden rounded-full border border-neutral-200 shadow-xs"
              >
                <Image
                  src="/assets/avatar/sajid.jpg"
                  alt="Sajid"
                  width={36}
                  height={36}
                  className="h-full w-full object-cover"
                />
              </Link>
            </div>
          </header>

          {/* Center Hero Content */}
          <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900">
                Hello, <span className="text-[#ff5e00]">Sajid</span>
              </h1>
              <p className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight text-neutral-400">
                Let&apos;s make your citizen services easier.
              </p>
              <p className="mt-2.5 text-xs sm:text-sm text-neutral-500">
                Your personal AI assistant for government services, forms, and knowledge.
              </p>
            </div>

            {/* Ask Anything Input Card */}
            <div className="mt-8 w-full rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] focus-within:border-neutral-300 focus-within:shadow-[0_6px_24px_rgba(0,0,0,0.07)] transition-all">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Ask Anything..."
                className="w-full resize-none bg-transparent text-sm sm:text-base text-neutral-900 placeholder:text-neutral-400 outline-none"
              />

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                  title="Attach document"
                  aria-label="Attach document"
                >
                  <MaterialIcon name="add" size={18} />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => router.push('/voice')}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                    title="Voice mode"
                    aria-label="Voice mode"
                  >
                    <MaterialIcon name="mic" size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                    aria-label="Send"
                  >
                    <MaterialIcon name="arrow_upward" size={17} />
                  </button>
                </div>
              </div>
            </div>

            {/* 3 Feature Cards */}
            <div className="mt-5 grid w-full grid-cols-1 gap-3.5 sm:grid-cols-3">
              {FEATURE_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSubmit(card.prompt)}
                  className="group flex flex-col items-start rounded-2xl border border-neutral-200/80 bg-white p-4 text-left shadow-2xs hover:border-neutral-300 hover:shadow-md transition-all cursor-pointer"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#ff5e00] text-white shadow-xs">
                    <MaterialIcon name={card.icon} size={18} />
                  </div>
                  <h2 className="mt-3.5 text-sm font-semibold text-neutral-900">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-500 line-clamp-2">
                    {card.description}
                  </p>
                </button>
              ))}
            </div>
          </main>

          <div className="h-4" />
        </div>
      </div>
    </div>
  );
}
