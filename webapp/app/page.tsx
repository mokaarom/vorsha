'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import AuthShaderBackground from '@/components/auth/AuthShaderBackground';
import MaterialIcon from '@/components/MaterialIcon';
import { supabase } from '@/lib/supabase';

const SUGGESTIONS = [
  'Apply for Smart NID card',
  'Track e-Passport status',
  'File zero tax return (e-TIN)',
];

export default function Page() {
  const [query, setQuery] = useState('');
  const [showCookies, setShowCookies] = useState(true);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const router = useRouter();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      if (session) {
        router.replace('/chats');
      } else {
        setCheckingAuth(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session) {
        router.replace('/chats');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [router]);

  const handleSubmit = (text?: string) => {
    const prompt = (text ?? query).trim();
    if (prompt) {
      router.push(`/chats?prompt=${encodeURIComponent(prompt)}`);
    } else {
      router.push('/chats');
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-black text-white font-sans">
        <div className="flex items-center gap-2 text-xs text-white/60">
          <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-ping" />
          <span>Loading Vorsha...</span>
        </div>
      </div>
    );
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'Escape') {
      setQuery('');
      textareaRef.current?.focus();
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-transparent text-white font-sans">
      <AuthShaderBackground />

      {/* Top Header with logo in top left and Login button in top right */}
      <header className="relative z-10 flex w-full items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" className="flex items-center" aria-label="Vorsha Home">
          <Image
            src="/assets/logo/white-icon.svg"
            alt="Vorsha"
            width={32}
            height={32}
            className="h-8 w-8"
            priority
          />
        </Link>
        <Link
          href="/auth/login"
          className="inline-flex items-center justify-center rounded-full bg-black px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-neutral-800 transition-colors active:scale-95"
        >
          Log in
        </Link>
      </header>

      {/* Middle Centered Text Area */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-20">
        <div className="w-full max-w-2xl flex flex-col items-center">
          <h1 className="mb-6 flex items-center justify-center gap-2.5 text-center text-3xl sm:text-[34px] font-medium tracking-tight text-white">
            <span>Ask</span>
            <Image
              src="/assets/logo/workdmark-color.svg"
              alt="Vorosha"
              width={220}
              height={60}
              className="h-12 sm:h-14 w-auto brightness-0 invert"
              priority
            />
          </h1>

          {/* Centered Input Card */}
          <div className="w-full rounded-2xl border border-white/15 bg-white/[0.08] backdrop-blur-2xl p-4 shadow-[0_8px_30px_rgba(0,0,0,0.2)] transition-all focus-within:border-white/30 focus-within:bg-white/[0.12]">
            <textarea
              ref={textareaRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder="Start typing — ask about any government service..."
              className="w-full resize-none bg-transparent text-base text-white placeholder:text-white/55 outline-none"
            />

            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 hover:bg-white/20 text-white/75 hover:text-white transition-all active:scale-95 cursor-pointer"
                title="Attach citizen document"
                aria-label="Attach citizen document"
              >
                <MaterialIcon name="attach_file" size={18} />
              </button>

              <button
                type="button"
                onClick={() => handleSubmit()}
                aria-label="Ask Vorsha"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-all active:scale-95 cursor-pointer ${
                  query.trim()
                    ? 'bg-white text-black hover:bg-neutral-200'
                    : 'bg-white/15 text-white/75 hover:bg-white/25 hover:text-white'
                }`}
              >
                <MaterialIcon name="arrow_upward" size={18} />
              </button>
            </div>
          </div>

          {/* Suggestion Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {SUGGESTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleSubmit(item)}
                className="rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-xl px-4 py-1.5 text-xs sm:text-sm text-white/80 hover:border-white/30 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Bottom-left Cookies Popup */}
      {showCookies && (
        <div className="fixed bottom-5 left-5 sm:bottom-6 sm:left-8 z-20 max-w-xs rounded-2xl border border-white/15 bg-white/[0.08] p-4 text-xs text-white/85 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-2xl">
          <p className="leading-relaxed">
            We use essential cookies to improve your Vorsha experience.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCookies(false)}
              className="rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-black hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => setShowCookies(false)}
              className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white/80 hover:bg-white/[0.14] hover:text-white transition-colors cursor-pointer"
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {/* Bottom-right Noor logo */}
      <footer className="relative z-10 flex w-full items-center justify-end px-6 py-5 sm:px-10">
        <Image
          src="/assets/logo/noor-logo.svg"
          alt="Noor"
          width={96}
          height={28}
          className="h-6 sm:h-7 w-auto brightness-0 invert"
        />
      </footer>
    </div>
  );
}
