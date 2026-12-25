'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';
import MaterialIcon from '@/components/MaterialIcon';
import PixelCard from '@/components/PixelCard';

const RECENT_CHATS = [
  {
    id: '0',
    title: 'ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স...',
    prompt: 'ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স করতে কী কী কাগজ লাগবে?',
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
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState<'home' | 'settings' | 'upgrade' | 'chat'>('home');
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('Sajid');
  const [phoneNumber, setPhoneNumber] = useState('01712-345678');
  const [languageMode, setLanguageMode] = useState<'bilingual' | 'bn' | 'en'>('bilingual');
  const [viewDensity, setViewDensity] = useState<'default' | 'compact' | 'spacious'>('compact');
  const [settingsToast, setSettingsToast] = useState<string | null>(null);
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
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col justify-between bg-black px-3.5 py-4 transition-transform duration-200 md:static md:translate-x-0 ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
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
                onClick={() => {
                  if (chat.id === '0') {
                    setActiveView('chat');
                    setIsMobileSidebarOpen(false);
                  } else {
                    handleSubmit(chat.prompt);
                  }
                }}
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
                onClick={() => setActiveView('upgrade')}
                className="mt-3 flex w-full items-center justify-center rounded-xl bg-white py-2 text-xs font-semibold text-black hover:bg-neutral-100 transition-colors cursor-pointer"
              >
                Upgrade
              </button>
            </div>
          </div>

          {/* Footer Links & User Avatar */}
          <div className="flex flex-col gap-1 border-t border-white/[0.08] pt-2">
            <Link
              href="/chat"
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
                    src="/assets/avatar/sajid.jpg"
                    alt="Sajid"
                    width={32}
                    height={32}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-white">Sajid</p>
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
                      setActiveView('settings');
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
                      setActiveView('settings');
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
                      setActiveView('upgrade');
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
                      setActiveView('settings');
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
        <div className="flex flex-1 flex-col justify-between overflow-y-auto bg-white text-black border-8 border-black md:border-0 rounded-2xl shadow-sm">
          {/* Top Bar */}
          <header className="flex w-full items-center justify-between px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 md:hidden cursor-pointer"
                aria-label="Open menu"
              >
                <MaterialIcon name="apps" size={20} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {(activeView === 'home' || activeView === 'chat') && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-200/60 transition-colors cursor-pointer"
                >
                  <span>Vorsha 1.0</span>
                  <MaterialIcon name="expand_more" size={18} className="text-neutral-500" />
                </button>
              )}
            </div>
          </header>

          {/* Center Hero Content / Embedded Views */}
          {activeView === 'settings' ? (
            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4 sm:px-8 overflow-y-auto">
              {settingsToast && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2 text-xs font-medium text-orange-800">
                  <MaterialIcon name="check_circle" size={16} className="text-orange-500" />
                  <span>{settingsToast}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                <div>
                  <h1 className="text-xl font-semibold text-neutral-900">Settings</h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Manage your citizen profile, language, and interface preferences.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveView('home')}
                    className="rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsToast('Settings saved');
                      setTimeout(() => setSettingsToast(null), 2500);
                    }}
                    className="rounded-lg bg-[#ff5e00] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#ea5300] transition-colors cursor-pointer"
                  >
                    Save changes
                  </button>
                </div>
              </div>

              <div className="divide-y divide-neutral-200">
                <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">Citizen profile</h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Personalize your citizen assistant.
                    </p>
                  </div>
                  <div className="flex-1 max-w-md space-y-2.5">
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 outline-none focus:border-[#ff5e00]"
                    />
                    <div className="flex overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 focus-within:border-[#ff5e00]">
                      <span className="border-r border-neutral-200 bg-neutral-100 px-3 py-2 text-xs text-neutral-500">
                        +880
                      </span>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full bg-transparent px-3 py-2 text-xs text-neutral-900 outline-none"
                      />
                    </div>
                  </div>
                </section>

                <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">Language preference</h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      Preferred assistant and UI language.
                    </p>
                  </div>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-xl">
                    {(
                      [
                        {
                          id: 'bilingual',
                          label: 'Bilingual (বাংলা + EN)',
                          title: 'স্বাগতম · Welcome',
                          lines: ['Smart NID', 'e-Passport', 'e-TIN'],
                          light: false,
                        },
                        {
                          id: 'bn',
                          label: 'বাংলা (Bengali)',
                          title: 'ভরসা সহকারী',
                          lines: ['স্মার্ট এনআইডি', 'ই-পাসপোর্ট', 'ভূমি সেবা'],
                          light: false,
                        },
                        {
                          id: 'en',
                          label: 'English (Official)',
                          title: 'Vorsha Assistant',
                          lines: ['Smart NID', 'e-Passport', 'Land Portal'],
                          light: true,
                        },
                      ] as const
                    ).map((opt) => {
                      const isSelected = languageMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setLanguageMode(opt.id)}
                          className="group text-left cursor-pointer focus:outline-none"
                        >
                          <div
                            className={`rounded-xl border p-2 transition-all ${isSelected
                                ? 'border-neutral-900 ring-1 ring-neutral-900/20 bg-neutral-50'
                                : 'border-neutral-200 bg-white hover:border-neutral-300'
                              }`}
                          >
                            <div
                              className={`rounded-lg p-2 ${opt.light
                                  ? 'bg-neutral-100 text-neutral-900 border border-neutral-200'
                                  : 'bg-neutral-900 text-white'
                                }`}
                            >
                              <div className="flex items-center gap-1 mb-1.5">
                                <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                              </div>
                              <div className="text-[9px] font-semibold truncate mb-1">
                                {opt.title}
                              </div>
                              <div className="space-y-1">
                                {opt.lines.map((line) => (
                                  <div
                                    key={line}
                                    className={`rounded px-1.5 py-0.5 text-[8px] truncate ${opt.light
                                        ? 'bg-white text-neutral-700'
                                        : 'bg-white/10 text-white/75'
                                      }`}
                                  >
                                    {line}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`mt-1.5 text-[11px] font-medium ${isSelected ? 'text-neutral-900' : 'text-neutral-500 group-hover:text-neutral-800'
                              }`}
                          >
                            {opt.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">Interface view</h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      How service lists are displayed.
                    </p>
                  </div>
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-xl">
                    {(
                      [
                        { id: 'default', label: 'Default', gap: 'gap-1.5', bar: 'h-1.5', rows: 4 },
                        { id: 'compact', label: 'Compact', gap: 'gap-1', bar: 'h-1', rows: 5 },
                        { id: 'spacious', label: 'Spacious', gap: 'gap-2', bar: 'h-2', rows: 3 },
                      ] as const
                    ).map((opt) => {
                      const isSelected = viewDensity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setViewDensity(opt.id)}
                          className="group text-left cursor-pointer focus:outline-none"
                        >
                          <div
                            className={`rounded-xl border p-2 transition-all ${isSelected
                                ? 'border-neutral-900 ring-1 ring-neutral-900/20 bg-neutral-50'
                                : 'border-neutral-200 bg-white hover:border-neutral-300'
                              }`}
                          >
                            <div className="rounded-lg bg-neutral-900 p-2">
                              <div className="text-[9px] font-medium text-white/80 mb-1.5">
                                Services
                              </div>
                              <div className={`flex flex-col ${opt.gap}`}>
                                {Array.from({ length: opt.rows }).map((_, idx) => (
                                  <div key={idx} className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5e00]/80" />
                                    <span className={`${opt.bar} flex-1 rounded bg-white/20`} />
                                    <span className={`${opt.bar} w-5 rounded bg-white/10`} />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div
                            className={`mt-1.5 text-[11px] font-medium ${isSelected ? 'text-neutral-900' : 'text-neutral-500 group-hover:text-neutral-800'
                              }`}
                          >
                            {opt.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </main>
          ) : activeView === 'upgrade' ? (
            <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-8 flex flex-col justify-center overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h1 className="text-xl sm:text-2xl font-semibold text-neutral-900">
                    Upgrade your Vorsha plan
                  </h1>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Unlock unlimited voice guidance and priority government service tracking.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setBilling('monthly')}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${billing === 'monthly' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600'
                        }`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setBilling('yearly')}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${billing === 'yearly' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600'
                        }`}
                    >
                      Yearly <span className="text-orange-600">-17%</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('home')}
                    className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 place-items-center">
                {[
                  {
                    id: 'free',
                    name: 'Citizen',
                    price: '৳0',
                    desc: 'Essential government service guidance.',
                    features: ['Smart NID & e-Passport guides', '10 voice queries / day', 'Bilingual support'],
                    cta: 'Current plan',
                    glowColor: '#71717a',
                    colors: ['#18181b', '#52525b', '#a1a1aa'],
                  },
                  {
                    id: 'plus',
                    name: 'Vorsha Plus',
                    badge: 'Popular',
                    price: billing === 'monthly' ? '৳299' : '৳249',
                    desc: 'Unlimited voice & document assistance.',
                    features: ['Unlimited voice & chat', 'Form pre-fill checklist', 'Priority e-TIN tracking'],
                    cta: 'Upgrade to Plus',
                    highlighted: true,
                    glowColor: '#ff6900',
                    colors: ['#ff5e00', '#fb923c', '#ea580c'],
                  },
                  {
                    id: 'pro',
                    name: 'Civic Pro',
                    price: billing === 'monthly' ? '৳799' : '৳649',
                    desc: 'For legal advisors & citizen desks.',
                    features: ['Everything in Plus', 'Multi-citizen workspace', 'Priority support'],
                    cta: 'Upgrade to Pro',
                    glowColor: '#ffa000',
                    colors: ['#ea580c', '#f59e0b', '#d97706'],
                  },
                ].map((plan) => (
                  <PixelCard
                    key={plan.id}
                    colors={plan.colors}
                    glowColor={plan.glowColor}
                    shape="square"
                    origin="center"
                    gap={5}
                    pixelSize={2.9}
                    speed={35}
                    revealDuration={600}
                    spotlight={0.5}
                    glow={0.4}
                    opacity={0.25}
                    fade={0.7}
                    trigger="hover"
                    radius={20}
                    clickPulse
                    intro
                    theme="light"
                    className={`w-full max-w-[300px] h-[320px] border ${plan.highlighted ? 'border-[#ff5e00]/50' : 'border-neutral-200'
                      }`}
                  >
                    <div className="flex h-full w-full flex-col justify-between p-5 text-left">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-sm font-semibold text-neutral-900">{plan.name}</h2>
                          {plan.badge && (
                            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                              {plan.badge}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-2xl font-bold text-neutral-900">{plan.price}</span>
                          <span className="text-[11px] text-neutral-500">/ month</span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-neutral-600">{plan.desc}</p>
                        <ul className="mt-3.5 space-y-1.5">
                          {plan.features.map((f) => (
                            <li key={f} className="flex items-center gap-1.5 text-[11px] text-neutral-700">
                              <MaterialIcon
                                name="check_circle"
                                size={14}
                                className={plan.highlighted ? 'text-[#ff5e00]' : 'text-neutral-400'}
                              />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`w-full rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer ${plan.id === 'free'
                            ? 'border border-neutral-200 bg-neutral-100 text-neutral-600'
                            : plan.highlighted
                              ? 'bg-[#ff5e00] text-white hover:bg-[#ea5300]'
                              : 'bg-neutral-900 text-white hover:bg-neutral-800'
                          }`}
                      >
                        {selectedPlan === plan.id ? 'Selected' : plan.cta}
                      </button>
                    </div>
                  </PixelCard>
                ))}
              </div>
            </main>
          ) : activeView === 'chat' ? (
            <main className="flex w-full flex-1 flex-col justify-between px-4 py-4 sm:px-6 overflow-y-auto">
              <div className="space-y-5 pb-6">
                {/* User Voice Bubble */}
                <div className="flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#ff5e00] px-4 py-3 text-white shadow-xs">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium text-white/85">
                      <MaterialIcon name="mic" size={13} />
                      <span>Voice</span>
                    </div>
                    <p className="text-sm leading-relaxed font-medium">
                      ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স করতে কী কী কাগজ লাগবে?
                    </p>
                  </div>
                </div>

                {/* AI Response Bubble */}
                <div className="flex justify-start gap-3">
                  <Image
                    src="/assets/logo/black-icon.svg"
                    alt="Vorsha"
                    width={28}
                    height={28}
                    className="h-7 w-7 shrink-0 mt-0.5"
                  />
                  <div className="max-w-[90%] rounded-2xl rounded-tl-sm border border-neutral-200 bg-neutral-50/70 px-4 py-3.5 text-neutral-800">
                    <p className="text-sm font-semibold text-neutral-900 mb-2">
                      ঢাকায় (DNCC / DSCC) রেস্টুরেন্টের ট্রেড লাইসেন্স করতে প্রয়োজনীয় কাগজপত্র:
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700 list-disc pl-4">
                      <li><span className="font-medium text-neutral-900">আবেদন ফরম:</span> সিটি কর্পোরেশনের নির্ধারিত পূরণকৃত ফরম।</li>
                      <li><span className="font-medium text-neutral-900">জাতীয় পরিচয়পত্র (NID):</span> আবেদনকারীর NID-এর সত্যায়িত ফটোকপি।</li>
                      <li><span className="font-medium text-neutral-900">ছবি:</span> পাসপোর্ট সাইজের ২–৩ কপি রঙিন ছবি।</li>
                      <li><span className="font-medium text-neutral-900">দোকান/জায়গার কাগজ:</span> ভাড়ার চুক্তিপত্র (Rental Agreement) অথবা নিজস্ব মালিকানার দলিল ও সর্বশেষ হোল্ডিং ট্যাক্স পরিশোধের রসিদ।</li>
                      <li><span className="font-medium text-neutral-900">e-TIN সার্টিফিকেট:</span> হালনাগাদ আয়কর নিবন্ধন সনদ।</li>
                      <li><span className="font-medium text-neutral-900">ফায়ার লাইসেন্স:</span> ফায়ার সার্ভিস ও সিভিল ডিফেন্সের ছাড়পত্র।</li>
                      <li><span className="font-medium text-neutral-900">নিরাপদ খাদ্য ও স্বাস্থ্য সনদ:</span> বাংলাদেশ নিরাপদ খাদ্য কর্তৃপক্ষ (BFSA) ও স্বাস্থ্য বিভাগের অনুমোদন।</li>
                      <li><span className="font-medium text-neutral-900">পরিবেশ ছাড়পত্র:</span> বড় রেস্টুরেন্ট বা কিচেনের ক্ষেত্রে পরিবেশ অধিদপ্তরের ছাড়পত্র (প্রযোজ্য ক্ষেত্রে)।</li>
                      <li><span className="font-medium text-neutral-900">কোম্পানি/পার্টনারশিপ হলে:</span> পার্টনারশিপ ডিড বা মেমোরেন্ডাম অব অ্যাসোসিয়েশন ও সার্টিফিকেট অব ইনকরপোরেশন।</li>
                    </ul>
                    <p className="mt-3 text-xs text-neutral-500">
                      টিপস: আপনি ঢাকা উত্তর (DNCC) বা ঢাকা দক্ষিণ (DSCC)-এর অনলাইন পোর্টাল থেকেও ই-ট্রেড লাইসেন্সের জন্য আবেদন করতে পারবেন।
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Ask Anything Input */}
              <div className="w-full rounded-2xl border border-neutral-200/90 bg-white p-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                    title="Attach document"
                    aria-label="Attach document"
                  >
                    <MaterialIcon name="add" size={18} />
                  </button>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask a follow-up..."
                    className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => router.push('/voice')}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
                    aria-label="Voice mode"
                  >
                    <MaterialIcon name="mic" size={18} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmit()}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white hover:bg-neutral-800 cursor-pointer"
                    aria-label="Send"
                  >
                    <MaterialIcon name="arrow_upward" size={17} />
                  </button>
                </div>
              </div>
            </main>
          ) : (
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between sm:justify-center px-4 py-6 sm:px-6">
              <div className="my-auto sm:my-0 text-center">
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

              <div className="mt-6 sm:mt-8 flex w-full flex-col gap-3 sm:gap-5">
                {/* 3 Feature / Suggestion Cards (Horizontal scrollable capsules with side fades on Mobile) */}
                <div className="relative w-full">
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white via-white/85 to-transparent sm:hidden" />
                  <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white via-white/85 to-transparent sm:hidden" />
                  <div className="flex flex-nowrap overflow-x-auto no-scrollbar px-2 sm:px-0 sm:grid w-full grid-cols-1 gap-2 sm:gap-3.5 sm:grid-cols-3">
                    {FEATURE_CARDS.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => handleSubmit(card.prompt)}
                        className="group flex shrink-0 whitespace-nowrap sm:whitespace-normal flex-row items-center gap-2.5 rounded-3xl border border-neutral-200/80 bg-white px-3.5 py-2 text-left shadow-2xs hover:border-neutral-300 hover:shadow-md transition-all cursor-pointer sm:flex-col sm:items-start sm:gap-0 sm:rounded-2xl sm:p-4"
                      >
                        <div className="flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full sm:rounded-lg bg-[#ff5e00] text-white shadow-xs">
                          <MaterialIcon name={card.icon} size={16} />
                        </div>
                        <h2 className="text-xs sm:mt-3.5 sm:text-sm font-semibold text-neutral-900">
                          {card.title}
                        </h2>
                        <p className="hidden sm:block mt-1 text-xs leading-relaxed text-neutral-500 line-clamp-2">
                          {card.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ask Anything Input Card (Bottom) */}
                <div className="w-full rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] focus-within:border-neutral-300 focus-within:shadow-[0_6px_24px_rgba(0,0,0,0.07)] transition-all">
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
                        className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
                        title="Voice mode"
                        aria-label="Voice mode"
                      >
                        <MaterialIcon name="mic" size={18} />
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
              </div>
            </main>
          )}

          <div className="h-4" />
        </div>
      </div>
    </div>
  );
}
