'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AuthSplitCard from '@/components/auth/AuthSplitCard';
import MaterialIcon from '@/components/MaterialIcon';

export default function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setSent(true);
  };

  return (
    <AuthSplitCard
      eyebrow="Reset access for"
      headline="Recover Your Citizen Account"
      backHref="/auth/login"
    >
      {sent ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-[#ff5e00]/25 bg-[#ff5e00]/10 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-[#8a2a00] dark:text-orange-200">
            <MaterialIcon name="check_circle" size={18} className="text-[#ff5e00] dark:text-orange-400" />
            <span>Verification code sent</span>
          </div>
          <p className="text-xs text-[#1c0702]/75 dark:text-white/70 leading-relaxed">
            If an account matches <span className="font-mono text-[#1c0702] dark:text-white">{identifier}</span>, you will receive a reset link or OTP shortly.
          </p>
          <Link
            href="/auth/login"
            className="inline-flex items-center justify-center rounded-xl bg-[#1c0702]/10 hover:bg-[#1c0702]/15 text-[#1c0702] dark:bg-white/10 dark:hover:bg-white/15 py-2.5 text-xs font-medium dark:text-white transition-colors"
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
            className="w-full rounded-xl bg-[#ff5e00]/[0.07] dark:bg-white/[0.1] px-4 py-3 text-sm text-[#1c0702] dark:text-white placeholder:text-[#1c0702]/45 dark:placeholder:text-white/45 outline-none focus:bg-[#ff5e00]/[0.12] dark:focus:bg-white/[0.15] transition-colors"
          />

          <button
            type="submit"
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff5e00] hover:bg-[#ea5300] py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(255,94,0,0.35)] hover:shadow-[0_6px_24px_rgba(255,94,0,0.48)] transition-all active:scale-[0.99] cursor-pointer"
          >
            <span>Send reset code</span>
            <MaterialIcon name="arrow_upward" size={16} className="rotate-90" />
          </button>

          <p className="mt-2 text-xs text-[#1c0702]/60 dark:text-white/55">
            Remembered your password?{' '}
            <Link
              href="/auth/login"
              className="font-medium text-[#ff5e00] hover:text-[#ea5300] dark:text-orange-400 dark:hover:text-orange-300 transition-colors"
            >
              Log in
            </Link>
          </p>
        </form>
      )}
    </AuthSplitCard>
  );
}
