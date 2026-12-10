'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthSplitCard from './AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';

export default function LoginForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      router.push('/home');
    }, 500);
  };

  return (
    <AuthSplitCard
      eyebrow="Login to"
      headline="Where Citizen Services Come Alive"
      backHref="/home"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="text"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="Enter email or phone (+880)"
          aria-label="Email or phone number"
          required
          className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          aria-label="Password"
          required
          className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
        />

        <div className="flex items-center justify-end">
          <Link
            href="/auth/forgot-password"
            className="text-xs text-[#1c0702]/55 hover:text-[#ff5e00] dark:text-white/50 dark:hover:text-orange-300 transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5e00] hover:bg-[#ea5300] disabled:opacity-60 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(255,94,0,0.35)] hover:shadow-[0_6px_24px_rgba(255,94,0,0.48)] transition-all active:scale-[0.99] cursor-pointer"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Log in'}</span>
          {!isSubmitting && <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />}
        </button>

        <p className="mt-2 text-xs text-[#1c0702]/60 dark:text-white/55">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/signup"
            className="font-medium text-[#ff5e00] hover:text-[#ea5300] dark:text-orange-400 dark:hover:text-orange-300 transition-colors"
          >
            Sign up
          </Link>
        </p>
      </form>
    </AuthSplitCard>
  );
}
