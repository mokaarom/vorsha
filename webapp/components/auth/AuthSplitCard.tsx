'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MaterialIcon from '@/components/MaterialIcon';

interface AuthSplitCardProps {
  eyebrow: string;
  headline: string;
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}

export default function AuthSplitCard({
  eyebrow,
  headline,
  backHref,
  backLabel = 'Back',
  children,
}: AuthSplitCardProps) {
  const router = useRouter();

  return (
    <div className="relative flex min-h-screen min-h-[100dvh] w-full flex-col md:flex-row bg-transparent text-white font-sans select-none">
      {/* Left Panel: Cover Artwork (desktop only) */}
      <div className="hidden md:flex w-full md:w-1/2 md:min-h-[100dvh] shrink-0 p-3 sm:p-4 md:p-6">
        <div className="relative h-60 sm:h-72 md:h-auto w-full flex-1 overflow-hidden rounded-xl sm:rounded-xl">
          <Image
            src="/assets/pages/auth/cover-auth.png"
            alt="Vorsha Citizen Assistant Preview"
            fill
            priority
            className="object-cover object-center"
          />
        </div>
      </div>

      {/* Right Panel: Clean Auth Form */}
      <div className="flex w-full md:w-1/2 flex-1 flex-col justify-between px-6 py-6 sm:px-12 sm:py-10 md:px-16 lg:px-24 md:py-14">
        {/* Top: Mobile White Wordmark -> '/' | Desktop Back Action */}
        <div className="flex justify-center md:justify-start">
          <Link
            href="/"
            className="md:hidden inline-flex items-center justify-center"
            aria-label="Vorsha Home"
          >
            <Image
              src="/assets/logo/workdmark-color.svg"
              alt="Vorsha"
              width={132}
              height={36}
              priority
              className="h-8 w-auto object-contain brightness-0 invert"
            />
          </Link>

          <div className="hidden md:block">
            {backHref ? (
              <Link
                href={backHref}
                className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/70 hover:text-white transition-colors"
              >
                <MaterialIcon
                  name="arrow_back"
                  size={16}
                  className="transition-transform duration-150 group-hover:-translate-x-0.5"
                />
                <span>{backLabel}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => router.back()}
                className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                <MaterialIcon
                  name="arrow_back"
                  size={16}
                  className="transition-transform duration-150 group-hover:-translate-x-0.5"
                />
                <span>{backLabel}</span>
              </button>
            )}
          </div>
        </div>

        {/* Middle: Heading + Form Content (centered on mobile, left-aligned on desktop) */}
        <div className="my-auto mx-auto md:mx-0 w-full max-w-md flex flex-col items-center text-center md:items-start md:text-left">
          <p className="text-sm sm:text-base font-medium text-white/80 mb-2">
            {eyebrow}
          </p>
          <h1 className="text-3xl sm:text-[38px] lg:text-[42px] font-bold tracking-tight text-white leading-[1.12] mb-7 sm:mb-8">
            {headline}
          </h1>

          <div className="w-full">{children}</div>
        </div>

        {/* Bottom: Builder Brand Footer */}
        <div className="pt-4 flex items-center justify-center md:justify-start gap-3.5 text-left">
          <div className="flex items-center gap-2.5">
            <Image
              src="/assets/logo/noor-logo.svg"
              alt="Noor Logo"
              width={28}
              height={34}
              className="h-8 w-auto shrink-0 object-contain invert brightness-200"
            />
          </div>
          <p className="text-[11px] leading-tight text-white/65">
            Built by Noor Technologies
            <br />
            for Citizen Services.
          </p>
        </div>
      </div>
    </div>
  );
}
