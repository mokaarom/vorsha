'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthSplitCard from './AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';
import { supabase } from '@/lib/supabase';

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setIsSubmitting(true);
    setErrorMsg('');

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMsg(error.message);
      setIsSubmitting(false);
      return;
    }

    router.replace('/chats');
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
      eyebrow="Login to"
      headline="Where Citizen Services Come Alive"
      backHref="/"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {errorMsg && (
          <div className="rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          aria-label="Email address"
          required
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            aria-label="Password"
            required
            className="w-full rounded-xl bg-white/[0.12] px-4 py-3 pr-14 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className="flex items-center justify-end">
          <Link
            href="/auth/forgot-password"
            className="text-xs text-white/60 hover:text-orange-300 transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black hover:bg-neutral-900 disabled:opacity-60 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(0,0,0,0.4)] transition-all active:scale-[0.99] cursor-pointer"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Log in'}</span>
          {!isSubmitting && <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />}
        </button>

        <p className="mt-2 text-center md:text-left text-xs text-white/65">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/signup"
            className="font-medium text-orange-400 hover:text-orange-300 transition-colors"
          >
            Sign up
          </Link>
        </p>
      </form>
    </AuthSplitCard>
  );
}
