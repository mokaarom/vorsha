'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';
import MaterialIcon from '@/components/MaterialIcon';
import PixelCard from '@/components/PixelCard';
import ChatThread from '@/components/chats/ChatThread';
import ChatComposer from '@/components/chats/ChatComposer';
import VoicePanel from '@/components/chats/VoicePanel';
import UpgradePanel from '@/components/chats/UpgradePanel';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';
import { askVorshaRag } from '@/lib/rag';

const RECENT_CHATS: { id: string; title: string; prompt: string }[] = [];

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
  const [activeView, setActiveView] = useState<'home' | 'settings' | 'upgrade' | 'chat' | 'voice'>('home');
  const [activeChatId, setActiveChatId] = useState<string>('0');
  const [recentChats, setRecentChats] = useState(RECENT_CHATS);
  const [customChats, setCustomChats] = useState<Record<string, { prompt: string; reply: string }>>({});
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [displayName, setDisplayName] = useState('Muntasir');
  const [phoneNumber, setPhoneNumber] = useState('01712-345678');
  const [nidNumber, setNidNumber] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [languageMode, setLanguageMode] = useState<'bilingual' | 'bn' | 'en'>('bilingual');
  const isBn = languageMode === 'bn';
  const [viewDensity, setViewDensity] = useState<'default' | 'compact' | 'spacious'>('compact');
  const [settingsToast, setSettingsToast] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const savedRecent = localStorage.getItem('vorsha_recent_chats');
        const savedCustom = localStorage.getItem('vorsha_custom_chats');
        if (savedRecent) setRecentChats(JSON.parse(savedRecent));
        if (savedCustom) setCustomChats(JSON.parse(savedCustom));
      } catch {
        // ignore parse errors
      }
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam === 'settings') {
        setActiveView('settings');
      } else if (viewParam === 'upgrade' || viewParam === 'upgrades') {
        setActiveView('upgrade');
      }
    }
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, phone, nid_number, avatar_url, language_mode, view_density')
        .eq('id', user.id)
        .single();
      if (data) {
        if (data.full_name) setDisplayName(data.full_name);
        if (data.phone) setPhoneNumber(data.phone);
        if (data.nid_number) setNidNumber(data.nid_number);
        if (data.avatar_url) setAvatarUrl(data.avatar_url);
        if (data.language_mode) setLanguageMode(data.language_mode as 'bilingual' | 'bn' | 'en');
        if (data.view_density) setViewDensity(data.view_density as 'default' | 'compact' | 'spacious');
      } else if (user.user_metadata?.full_name) {
        setDisplayName(user.user_metadata.full_name);
      }

      const { data: chatRows } = await supabase
        .from('chats')
        .select('id, title')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (chatRows && chatRows.length > 0) {
        setRecentChats(chatRows.map((c) => ({ id: c.id, title: c.title, prompt: c.title })));
        const { data: msgRows } = await supabase
          .from('messages')
          .select('chat_id, role, content')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        if (msgRows) {
          const grouped: Record<string, { prompt: string; reply: string }> = {};
          for (const m of msgRows) {
            if (!grouped[m.chat_id]) grouped[m.chat_id] = { prompt: '', reply: '' };
            if (m.role === 'user') grouped[m.chat_id].prompt = m.content;
            else grouped[m.chat_id].reply = m.content;
          }
          setCustomChats(grouped);
        }
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const targetUrl =
      activeView === 'settings'
        ? '/chats?view=settings'
        : activeView === 'upgrade'
          ? '/chats?view=upgrade'
          : activeView === 'voice'
            ? '/chats?view=voice'
            : '/chats';
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, [activeView]);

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

  const handleSubmit = async (text?: string) => {
    const prompt = (text ?? query).trim();
    if (!prompt) {
      setActiveView('voice');
      return;
    }
    const newId = `chat-${Date.now()}`;
    const shortTitle = prompt.length > 34 ? `${prompt.slice(0, 34)}...` : prompt;
    setRecentChats((prev) => {
      const next = [{ id: newId, title: shortTitle, prompt }, ...prev];
      if (typeof window !== 'undefined') {
        localStorage.setItem('vorsha_recent_chats', JSON.stringify(next));
      }
      return next;
    });
    setCustomChats((prev) => {
      const next = { ...prev, [newId]: { prompt, reply: 'উত্তর তৈরি হচ্ছে...' } };
      if (typeof window !== 'undefined') {
        localStorage.setItem('vorsha_custom_chats', JSON.stringify(next));
      }
      return next;
    });
    setActiveChatId(newId);
    setActiveView('chat');
    setQuery('');

    const reply = await askVorshaRag(prompt);
    setCustomChats((prev) => {
      const next = { ...prev, [newId]: { prompt, reply } };
      if (typeof window !== 'undefined') {
        localStorage.setItem('vorsha_custom_chats', JSON.stringify(next));
      }
      return next;
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: insertedChat } = await supabase
        .from('chats')
        .insert({ user_id: user.id, title: shortTitle })
        .select('id')
        .single();

      if (insertedChat) {
        const dbChatId = insertedChat.id;
        await supabase.from('messages').insert([
          { chat_id: dbChatId, user_id: user.id, role: 'user', content: prompt },
          { chat_id: dbChatId, user_id: user.id, role: 'assistant', content: reply },
        ]);
        setRecentChats((prev) =>
          prev.map((c) => (c.id === newId ? { ...c, id: dbChatId } : c))
        );
        setCustomChats((prev) => {
          const next: Record<string, { prompt: string; reply: string }> = {
            ...prev,
            [dbChatId]: { prompt, reply },
          };
          delete next[newId];
          return next;
        });
        setActiveChatId(dbChatId);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className={`flex h-screen h-[100dvh] w-full overflow-hidden bg-black text-white ${isBn ? 'font-[family-name:var(--font-bangla)]' : 'font-sans'
        }`}
    >
      {/* Global Floating Toast */}
      {settingsToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-orange-200 bg-white/95 px-4 py-2 text-xs font-medium text-orange-800 shadow-lg backdrop-blur-md animate-[fadeSlideUp_0.25s_ease-out]">
          <MaterialIcon name="check_circle" size={16} className="text-[#ff5e00]" />
          <span>{settingsToast}</span>
        </div>
      )}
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
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm font-normal text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <MaterialIcon name="add" size={18} className="text-neutral-300" />
              <span>{isBn ? 'নতুন চ্যাট' : 'New chat'}</span>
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
              <span>{isBn ? 'চ্যাট খুঁজুন' : 'Search chat'}</span>
            </Link>
            <Link
              href="/chat"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <MaterialIcon name="groups" size={18} className="text-neutral-400" />
              <span>{isBn ? 'সেবা সমূহ' : 'Services'}</span>
            </Link>
          </nav>

          {/* Recent Chats */}
          <div className="mt-2 flex flex-col gap-1.5">
            <span className="px-3 text-[11px] font-medium text-neutral-500">
              {isBn ? 'সাম্প্রতিক' : 'Recent'}
            </span>
            {recentChats.length === 0 ? (
              <p className="px-3 py-2 text-xs text-neutral-500">
                {isBn ? 'এখনো কোনো চ্যাট নেই' : 'No recent chats yet'}
              </p>
            ) : (
              recentChats.map((chat) => (
                <button
                  key={chat.id}
                  type="button"
                  onClick={() => {
                    setActiveChatId(chat.id);
                    setActiveView('chat');
                    setIsMobileSidebarOpen(false);
                  }}
                  className="w-full truncate rounded-lg px-3 py-2 text-left text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                >
                  {chat.title}
                </button>
              ))
            )}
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
              <span>{isBn ? 'সাহায্য কেন্দ্র' : 'Help Center'}</span>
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
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/10 text-xs font-semibold text-white">
                  {avatarUrl ? (
                    <Image
                      src={avatarUrl}
                      alt={displayName || 'User'}
                      width={32}
                      height={32}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{(displayName || 'U').charAt(0).toUpperCase()}</span>
                  )}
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
                    onClick={async () => {
                      setIsAvatarMenuOpen(false);
                      await supabase.auth.signOut();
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
        <div className="flex flex-1 flex-col justify-between overflow-y-auto no-scrollbar bg-white text-black border-8 border-black md:border-0 rounded-2xl shadow-sm">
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
              {(activeView === 'home' || activeView === 'chat' || activeView === 'voice') && (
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
            <main className="w-full flex-1 px-4 py-4 sm:px-8 overflow-y-auto no-scrollbar">

              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                <div>
                  <h1 className="font-[family-name:var(--font-bangla)] text-xl font-bold text-neutral-900">
                    {isBn ? 'সেটিংস' : 'Settings'}
                  </h1>
                  <p className="font-[family-name:var(--font-bangla)] text-xs font-normal text-neutral-500 mt-0.5">
                    {isBn
                      ? 'আপনার নাগরিক প্রোফাইল, ভাষা এবং ইন্টারফেস পছন্দসমূহ পরিচালনা করুন।'
                      : 'Manage your citizen profile, language, and interface preferences.'}
                  </p>
                </div>
              </div>

              <div className="divide-y divide-neutral-200">
                <section className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">
                      {isBn ? 'প্রোফাইল ছবি' : 'Profile photo'}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {isBn ? 'আপনার নাগরিক অ্যাভাটার আপডেট করুন।' : 'Update your citizen avatar.'}
                    </p>
                  </div>
                  <div className="flex-1 flex items-center gap-4">
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-neutral-100 text-lg font-semibold text-neutral-500">
                      {avatarUrl ? (
                        <Image
                          src={avatarUrl}
                          alt={displayName || 'Profile'}
                          width={56}
                          height={56}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{(displayName || 'U').charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setAvatarUrl(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      rounded="full"
                      size="md"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      Replace photo
                    </Button>
                  </div>
                </section>

                <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">
                      {isBn ? 'নাগরিক প্রোফাইল' : 'Citizen profile'}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {isBn ? 'আপনার নাগরিক সহকারীকে ব্যক্তিগতকৃত করুন।' : 'Personalize your citizen assistant.'}
                    </p>
                  </div>
                  <div className="flex-1 max-w-md space-y-2.5">
                    <Input
                      type="text"
                      rounded="full"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Full name"
                    />
                    <Input
                      type="tel"
                      prefix="+880"
                      rounded="full"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="01712-345678"
                    />
                    <Input
                      type="text"
                      rounded="full"
                      value={nidNumber}
                      onChange={(e) => setNidNumber(e.target.value)}
                      placeholder="NID / Birth Registration No. (Optional)"
                    />
                  </div>
                </section>

                <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                  <div className="md:w-56 shrink-0">
                    <h2 className="text-xs font-semibold text-neutral-900">
                      {isBn ? 'ভাষার পছন্দ' : 'Language preference'}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {isBn ? 'সহকারী ও ইন্টারফেসের ভাষা নির্বাচন করুন।' : 'Preferred assistant and UI language.'}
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
                    <h2 className="text-xs font-semibold text-neutral-900">
                      {isBn ? 'ইন্টারফেস ভিউ' : 'Interface view'}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {isBn ? 'সেবার তালিকা কীভাবে প্রদর্শিত হবে।' : 'How service lists are displayed.'}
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

              {/* Floating Fixed Orange Capsule (Bottom Middle on Mobile, Bottom Right on Desktop) */}
              <div className="fixed bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-8 md:bottom-6 md:translate-x-0 z-30 flex items-center gap-2 rounded-full bg-[#ff5e00] p-1.5 shadow-[0_8px_24px_rgba(255,94,0,0.35)]">
                <Button
                  type="button"
                  variant="ghost"
                  rounded="full"
                  onClick={() => setActiveView('home')}
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  rounded="full"
                  disabled={isSavingSettings}
                  onClick={async () => {
                    setIsSavingSettings(true);
                    const { data: { user } } = await supabase.auth.getUser();
                    if (user) {
                      const { error } = await supabase.from('profiles').upsert({
                        id: user.id,
                        full_name: displayName,
                        phone: phoneNumber,
                        nid_number: nidNumber,
                        avatar_url: avatarUrl,
                        language_mode: languageMode,
                        view_density: viewDensity,
                        updated_at: new Date().toISOString(),
                      });
                      setSettingsToast(error ? error.message : 'Settings saved');
                    } else {
                      setSettingsToast('Please log in to save settings');
                    }
                    setIsSavingSettings(false);
                    setTimeout(() => setSettingsToast(null), 2500);
                  }}
                  className="border-0 bg-white text-[#ff5e00] hover:bg-neutral-100"
                >
                  {isSavingSettings
                    ? isBn
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'Saving...'
                    : isBn
                      ? 'সংরক্ষণ করুন'
                      : 'Save changes'}
                </Button>
              </div>
            </main>
          ) : activeView === 'upgrade' ? (
            <UpgradePanel onBack={() => setActiveView('home')} isBn={isBn} />
          ) : activeView === 'voice' ? (
            <VoicePanel onClose={() => setActiveView('home')} />
          ) : activeView === 'chat' ? (
            <main className="flex w-full flex-1 flex-col justify-between overflow-hidden px-4 py-4 sm:px-6 min-h-0">
              <ChatThread chatId={activeChatId} customChat={customChats[activeChatId]} />
              <ChatComposer
                value={query}
                onChange={setQuery}
                onSubmit={() => handleSubmit()}
                onVoiceClick={() => setActiveView('voice')}
              />
            </main>
          ) : (
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between sm:justify-center px-4 py-6 sm:px-6">
              <div className="my-auto sm:my-0 text-center">
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900">
                  {isBn ? 'হ্যালো,' : 'Hello,'}{' '}
                  <span className="text-[#ff5e00]">{displayName || 'Muntasir'}</span>
                </h1>
                <p className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight text-neutral-400">
                  {isBn
                    ? 'আপনার নাগরিক সেবাগুলো আরও সহজ করি।'
                    : "Let's make your citizen services easier."}
                </p>
                <p className="mt-2.5 text-xs sm:text-sm text-neutral-500">
                  {isBn
                    ? 'সরকারি সেবা, ফরম এবং তথ্যের জন্য আপনার ব্যক্তিগত এআই সহকারী।'
                    : 'Your personal AI assistant for government services, forms, and knowledge.'}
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
                    placeholder={isBn ? 'যেকোনো কিছু জিজ্ঞাসা করুন...' : 'Ask Anything...'}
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
                        onClick={() => setActiveView('voice')}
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

      {/* Premium Not Launched Yet Modal */}
      {showPremiumModal && (
        <div
          onClick={() => setShowPremiumModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 text-center text-neutral-900 shadow-2xl animate-[fadeSlideUp_0.2s_ease-out]"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-[#ff5e00]">
              <MaterialIcon name="auto_awesome" size={22} />
            </div>
            <h3 className="mt-3 text-base font-semibold text-neutral-950">
              Coming Soon
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
              We have not launched our premium products yet. Stay tuned!
            </p>
            <Button
              type="button"
              variant="primary"
              rounded="full"
              size="md"
              onClick={() => setShowPremiumModal(false)}
              className="mt-5 w-full"
            >
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
