'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthSplitCard from '@/components/auth/AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';
import { supabase } from '@/lib/supabase';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [sent, setSent] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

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
    return () => {
      mounted = false;
    };
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setSent(true);
  };

  if (checkingAuth) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black text-white font-sans">
        <div className="flex items-center gap-2 text-xs text-white/60">
          <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-ping" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  return (
    <AuthSplitCard
      eyebrow="Reset access for"
      headline="Recover Your Citizen Account"
      backHref="/auth/login"
    >
      {sent ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-orange-500/25 bg-orange-500/10 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-orange-200">
            <MaterialIcon name="check_circle" size={18} className="text-orange-400" />
            <span>Verification code sent</span>
          </div>
          <p className="text-xs text-white/75 leading-relaxed">
            If an account matches <span className="font-mono text-white">{identifier}</span>, you will receive a reset link or OTP shortly.
          </p>
          <Link
            href="/auth/login"
            className="inline-flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 py-2.5 text-xs font-medium text-white transition-colors"
          >
            Return to login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Enter registered email or phone (+880)"
            aria-label="Registered email or phone number"
            required
            className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
          />

          <button
            type="submit"
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black hover:bg-neutral-900 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(0,0,0,0.4)] transition-all active:scale-[0.99] cursor-pointer"
          >
            <span>Send reset code</span>
            <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />
          </button>

          <p className="mt-2 text-center md:text-left text-xs text-white/65">
            Remembered your password?{' '}
            <Link
              href="/auth/login"
              className="font-medium text-orange-400 hover:text-orange-300 transition-colors"
            >
              Log in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitCard>
  );
}
