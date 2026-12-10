'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuthSplitCard from '@/components/auth/AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phoneOrEmail.trim() || !password.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      router.push('/home');
    }, 500);
  };

  return (
    <AuthSplitCard
      eyebrow="Sign up for"
      headline="Your Voice for Every Service"
      backHref="/auth/login"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter full name"
          aria-label="Full name"
          required
          className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
        />

        <input
          type="text"
          value={phoneOrEmail}
          onChange={(e) => setPhoneOrEmail(e.target.value)}
          placeholder="Enter email or phone (+880)"
          aria-label="Email or phone number"
          required
          className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
        />

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Create password"
          aria-label="Create password"
          required
          className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5e00] hover:bg-[#ea5300] disabled:opacity-60 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(255,94,0,0.35)] hover:shadow-[0_6px_24px_rgba(255,94,0,0.48)] transition-all active:scale-[0.99] cursor-pointer"
        >
          <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
          {!isSubmitting && <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />}
        </button>

        <p className="mt-2 text-xs text-[#1c0702]/60 dark:text-white/55">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="font-medium text-[#ff5e00] hover:text-[#ea5300] dark:text-orange-400 dark:hover:text-orange-300 transition-colors"
          >
            Log in
          </Link>
        </p>
      </form>
    </AuthSplitCard>
  );
}
