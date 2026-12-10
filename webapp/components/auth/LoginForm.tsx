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
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          aria-label="Password"
          required
          className="w-full rounded-xl bg-white/[0.12] px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/[0.18] transition-colors"
        />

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
