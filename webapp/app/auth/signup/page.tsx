'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthSplitCard from '@/components/auth/AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';
import { supabase } from '@/lib/supabase';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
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
    if (!fullName.trim() || !email.trim() || !password.trim()) return;
    setIsSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/login`,
      },
    });

    if (error) {
      setErrorMsg(error.message);
      setIsSubmitting(false);
      return;
    }

    if (data.session) {
      router.replace('/chats');
    } else {
      setInfoMsg('Check your email to confirm your account before logging in.');
      setIsSubmitting(false);
    }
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
      eyebrow="Sign up for"
      headline="Your Voice for Every Service"
      backHref="/auth/login"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {errorMsg && (
          <div className="rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2 text-xs text-red-200">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-200">
            {infoMsg}
          </div>
        )}

        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter full name"
          aria-label="Full name"
          required
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          aria-label="Email address"
          required
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create password (min 6 chars)"
          aria-label="Create password"
          minLength={6}
          required
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black hover:bg-neutral-900 disabled:opacity-60 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(0,0,0,0.4)] transition-all active:scale-[0.99] cursor-pointer"
        >
          <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
          {!isSubmitting && <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />}
        </button>

        <p className="mt-2 text-center md:text-left text-xs text-white/65">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="font-medium text-orange-400 hover:text-orange-300 transition-colors"
          >
            Log in
          </Link>
        </p>
      </form>
    </AuthSplitCard>
  );
}
