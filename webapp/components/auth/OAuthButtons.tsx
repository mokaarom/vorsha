'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';

interface OAuthButtonsProps {
  onError?: (msg: string) => void;
}

export default function OAuthButtons({ onError }: OAuthButtonsProps) {
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'azure' | 'github' | null>(null);

  const handleOAuth = async (provider: 'google' | 'azure' | 'github') => {
    setLoadingProvider(provider);
    onError?.('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/chats`,
      },
    });
    if (error) {
      onError?.(error.message);
      setLoadingProvider(null);
    }
  };

  return (
    <div className="mt-3 space-y-2.5">
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-white/15" />
        <span className="text-[11px] uppercase tracking-wider text-white/45">Or continue with</span>
        <div className="h-px flex-1 bg-white/15" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => handleOAuth('google')}
          aria-label="Continue with Google"
          className="flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] py-2.5 hover:bg-white/[0.16] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loadingProvider === 'google' ? (
            <span className="text-xs text-white">...</span>
          ) : (
            <Image
              src="/assets/pages/auth/google.svg"
              alt="Google"
              width={18}
              height={18}
              className="h-4.5 w-4.5 brightness-0 invert"
            />
          )}
        </button>

        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => handleOAuth('azure')}
          aria-label="Continue with Microsoft"
          className="flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] py-2.5 hover:bg-white/[0.16] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loadingProvider === 'azure' ? (
            <span className="text-xs text-white">...</span>
          ) : (
            <Image
              src="/assets/pages/auth/microsoft.svg"
              alt="Microsoft"
              width={18}
              height={18}
              className="h-4.5 w-4.5 brightness-0 invert"
            />
          )}
        </button>

        <button
          type="button"
          disabled={loadingProvider !== null}
          onClick={() => handleOAuth('github')}
          aria-label="Continue with GitHub"
          className="flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] py-2.5 hover:bg-white/[0.16] disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loadingProvider === 'github' ? (
            <span className="text-xs text-white">...</span>
          ) : (
            <Image
              src="/assets/pages/auth/github.svg"
              alt="GitHub"
              width={18}
              height={18}
              className="h-4.5 w-4.5 brightness-0 invert"
            />
          )}
        </button>
      </div>
    </div>
  );
}
