'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import MaterialIcon from '@/components/MaterialIcon';
import AudioMessagePlayer from './AudioMessagePlayer';

interface ChatThreadProps {
  chatId: string;
  customChat?: { prompt: string; reply: string };
}

const TRADE_LICENSE_ITEMS = [
  { title: 'আবেদন ফরম:', desc: 'সিটি কর্পোরেশনের নির্ধারিত পূরণকৃত ফরম।' },
  { title: 'জাতীয় পরিচয়পত্র (NID):', desc: 'আবেদনকারীর NID-এর সত্যায়িত ফটোকপি।' },
  { title: 'ছবি:', desc: 'পাসপোর্ট সাইজের ২–৩ কপি রঙিন ছবি।' },
  {
    title: 'দোকান/জায়গার কাগজ:',
    desc: 'ভাড়ার চুক্তিপত্র (Rental Agreement) অথবা নিজস্ব মালিকানার দলিল ও সর্বশেষ হোল্ডিং ট্যাক্স পরিশোধের রসিদ।',
  },
  { title: 'e-TIN সার্টিফিকেট:', desc: 'হালনাগাদ আয়কর নিবন্ধন সনদ।' },
  { title: 'ফায়ার লাইসেন্স:', desc: 'ফায়ার সার্ভিস ও সিভিল ডিফেন্সের ছাড়পত্র।' },
  {
    title: 'নিরাপদ খাদ্য ও স্বাস্থ্য সনদ:',
    desc: 'বাংলাদেশ নিরাপদ খাদ্য কর্তৃপক্ষ (BFSA) ও স্বাস্থ্য বিভাগের অনুমোদন।',
  },
  {
    title: 'পরিবেশ ছাড়পত্র:',
    desc: 'বড় রেস্টুরেন্ট বা কিচেনের ক্ষেত্রে পরিবেশ অধিদপ্তরের ছাড়পত্র (প্রযোজ্য ক্ষেত্রে)।',
  },
  {
    title: 'কোম্পানি/পার্টনারশিপ হলে:',
    desc: 'পার্টনারশিপ ডিড বা মেমোরেন্ডাম অব অ্যাসোসিয়েশন ও সার্টিফিকেট অব ইনকরপোরেশন।',
  },
];

const TRADE_LICENSE_SOURCES = [
  { label: 'সিটি কর্পোরেশন আইন, ২০০৯', domain: 'bdlaws.minlaw.gov.bd', href: 'http://bdlaws.minlaw.gov.bd/' },
  { label: 'DNCC ই-ট্রেড লাইসেন্স', domain: 'dncc.gov.bd', href: 'https://dncc.gov.bd/' },
  { label: 'DSCC ট্রেড লাইসেন্স', domain: 'dscc.gov.bd', href: 'https://dscc.gov.bd/' },
  { label: 'নিরাপদ খাদ্য আইন, ২০১৩', domain: 'bfsa.gov.bd', href: 'https://bfsa.gov.bd/' },
  { label: 'ফায়ার লাইসেন্স (আইন, ২০০৩)', domain: 'fireservice.gov.bd', href: 'https://fireservice.gov.bd/' },
];

export default function ChatThread({ chatId, customChat }: ChatThreadProps) {
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);

  useEffect(() => {
    if (!customChat) return;
    setIsThinking(true);
    const timer = setTimeout(() => setIsThinking(false), 650);
    if (chatId === '1') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              How do I check the status of my Smart NID card correction?
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              How to check your Smart NID correction status:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Visit the official Bangladesh Election Commission portal (<span className="font-medium text-neutral-900">services.nidw.gov.bd</span>).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Log in with your NID number, date of birth, and mobile OTP verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Open <span className="font-medium text-neutral-900">Application Status</span> to see whether your correction is Pending, Approved, or Ready for Smart Card printing.</span>
              </li>
            </ul>

            {/* Horizontal Minimal Capsule Sources */}
            <div className="pt-1">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                {[
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
                ].map((label, idx) => (
                  <a
                    key={idx}
                    href="https://services.nidw.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3 py-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[240px] truncate">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '2') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              Track my e-Passport application status and police verification online.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              e-Passport &amp; Police Verification Tracking:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Go to <span className="font-medium text-neutral-900">epassport.gov.bd/authorization/application-status</span>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Enter your <span className="font-medium text-neutral-900">Online Registration ID (OID)</span> or Application ID along with your Date of Birth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>If the status shows <span className="font-medium text-neutral-900">Police Verification Pending</span>, keep your NID, utility bill, and birth certificate ready for the Special Branch (SB) officer.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return () => clearTimeout(timer);
  }, [chatId, customChat]);

  if (customChat) {
    if (chatId === '1') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              How do I check the status of my Smart NID card correction?
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              How to check your Smart NID correction status:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Visit the official Bangladesh Election Commission portal (<span className="font-medium text-neutral-900">services.nidw.gov.bd</span>).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Log in with your NID number, date of birth, and mobile OTP verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Open <span className="font-medium text-neutral-900">Application Status</span> to see whether your correction is Pending, Approved, or Ready for Smart Card printing.</span>
              </li>
            </ul>

            {/* Horizontal Minimal Capsule Sources */}
            <div className="pt-1">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                {[
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
                ].map((label, idx) => (
                  <a
                    key={idx}
                    href="https://services.nidw.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3 py-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[240px] truncate">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '2') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              Track my e-Passport application status and police verification online.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              e-Passport &amp; Police Verification Tracking:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Go to <span className="font-medium text-neutral-900">epassport.gov.bd/authorization/application-status</span>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Enter your <span className="font-medium text-neutral-900">Online Registration ID (OID)</span> or Application ID along with your Date of Birth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>If the status shows <span className="font-medium text-neutral-900">Police Verification Pending</span>, keep your NID, utility bill, and birth certificate ready for the Special Branch (SB) officer.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end animate-[fadeSlideUp_0.25s_ease-out]">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">{customChat.prompt}</p>
          </div>
        </div>

        <div className="flex items-start gap-3.5 animate-[fadeSlideUp_0.3s_ease-out]">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="mt-4 pt-1 min-w-0 flex-1 space-y-2 text-neutral-800">
            {isThinking ? (
              <div className="flex items-center gap-1.5 py-2">
                <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce [animation-delay:-0.3s]" />
                <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce [animation-delay:-0.15s]" />
                <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce" />
              </div>
            ) : (
              <p className="text-sm leading-relaxed text-neutral-800 animate-[fadeSlideUp_0.25s_ease-out]">
                {customChat.reply}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (chatId === 'report') {
    if (chatId === '1') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              How do I check the status of my Smart NID card correction?
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              How to check your Smart NID correction status:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Visit the official Bangladesh Election Commission portal (<span className="font-medium text-neutral-900">services.nidw.gov.bd</span>).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Log in with your NID number, date of birth, and mobile OTP verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Open <span className="font-medium text-neutral-900">Application Status</span> to see whether your correction is Pending, Approved, or Ready for Smart Card printing.</span>
              </li>
            </ul>

            {/* Horizontal Minimal Capsule Sources */}
            <div className="pt-1">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                {[
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
                ].map((label, idx) => (
                  <a
                    key={idx}
                    href="https://services.nidw.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3 py-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[240px] truncate">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '2') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              Track my e-Passport application status and police verification online.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              e-Passport &amp; Police Verification Tracking:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Go to <span className="font-medium text-neutral-900">epassport.gov.bd/authorization/application-status</span>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Enter your <span className="font-medium text-neutral-900">Online Registration ID (OID)</span> or Application ID along with your Date of Birth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>If the status shows <span className="font-medium text-neutral-900">Police Verification Pending</span>, keep your NID, utility bill, and birth certificate ready for the Special Branch (SB) officer.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] p-3 text-white shadow-sm">
            <div className="overflow-hidden rounded-2xl mb-2.5 border border-white/15">
              <Image
                src="/assets/pages/chats/image.png"
                alt="Submitted evidence"
                width={420}
                height={260}
                className="w-full max-h-60 object-cover"
              />
            </div>
            <p className="px-1 text-sm leading-relaxed font-medium">
              এই ছবিটি দেখে সংশ্লিষ্ট কর্তৃপক্ষের কাছে প্রয়োজনীয় ব্যবস্থা নেওয়ার জন্য পাঠিয়ে দিন।
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-2.5 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              আমি আপনার পাঠানো ছবির তথ্য সংশ্লিষ্ট কর্তৃপক্ষের কাছে পাঠিয়ে দিয়েছি।
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-neutral-600">
              ছবিটি যাচাই করে প্রয়োজনীয় বিবরণসহ সংশ্লিষ্ট সরকারি দপ্তরে (সিটি কর্পোরেশন / স্থানীয় প্রশাসন) অভিযোগ ও তথ্য প্রেরণ করা হয়েছে। কর্তৃপক্ষ বিষয়টি পর্যালোচনা করে পরবর্তী পদক্ষেপ গ্রহণ করবে।
            </p>
            <div className="pt-1">
              <a
                href="tel:333"
                className="inline-flex items-center gap-2 rounded-3xl bg-[#ff5e00] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#ea5300] transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-white" aria-hidden="true">
                  <path d="M6.62 10.79a15.053 15.053 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z" />
                </svg>
                <span>কর্তৃপক্ষকে কল করুন</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === 'mutation') {
    if (chatId === '1') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              How do I check the status of my Smart NID card correction?
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              How to check your Smart NID correction status:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Visit the official Bangladesh Election Commission portal (<span className="font-medium text-neutral-900">services.nidw.gov.bd</span>).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Log in with your NID number, date of birth, and mobile OTP verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Open <span className="font-medium text-neutral-900">Application Status</span> to see whether your correction is Pending, Approved, or Ready for Smart Card printing.</span>
              </li>
            </ul>

            {/* Horizontal Minimal Capsule Sources */}
            <div className="pt-1">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                {[
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
                ].map((label, idx) => (
                  <a
                    key={idx}
                    href="https://services.nidw.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3 py-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[240px] truncate">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '2') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              Track my e-Passport application status and police verification online.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              e-Passport &amp; Police Verification Tracking:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Go to <span className="font-medium text-neutral-900">epassport.gov.bd/authorization/application-status</span>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Enter your <span className="font-medium text-neutral-900">Online Registration ID (OID)</span> or Application ID along with your Date of Birth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>If the status shows <span className="font-medium text-neutral-900">Police Verification Pending</span>, keep your NID, utility bill, and birth certificate ready for the Special Branch (SB) officer.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <div className="mb-2 inline-flex items-center gap-2 rounded-2xl bg-white/20 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-xs">
              <MaterialIcon name="attach_file" size={14} />
              <span>Land_Mutation_Agreement.pdf</span>
            </div>
            <p className="text-sm leading-relaxed font-medium">
              এই জমির নামজারি (Mutation) সংক্রান্ত আইনি চুক্তিপত্রটি পড়ে আমাকে সহজ ভাষায় বুঝিয়ে দিন।
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              আপনার জমির নামজারি (e-Mutation) চুক্তিপত্রের সহজ সারসংক্ষেপ:
            </p>
            <p className="text-xs sm:text-sm leading-relaxed text-neutral-600">
              দলিলটি অনুযায়ী, বিক্রেতা ও ক্রেতার মধ্যে জমির মালিকানা হস্তান্তর সম্পন্ন হয়েছে এবং খতিয়ান হালনাগাদের জন্য সহকারী কমিশনার (ভূমি) বরাবর নামজারির আবেদন করার শর্ত উল্লেখ রয়েছে। নিচের অডিওটি শুনে পুরো বিষয়টি সহজে বুঝে নিতে পারেন:
            </p>
            <AudioMessagePlayer />
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '1') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              How do I check the status of my Smart NID card correction?
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              How to check your Smart NID correction status:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Visit the official Bangladesh Election Commission portal (<span className="font-medium text-neutral-900">services.nidw.gov.bd</span>).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Log in with your NID number, date of birth, and mobile OTP verification.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Open <span className="font-medium text-neutral-900">Application Status</span> to see whether your correction is Pending, Approved, or Ready for Smart Card printing.</span>
              </li>
            </ul>

            {/* Horizontal Minimal Capsule Sources */}
            <div className="pt-1">
              <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-1">
                {[
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ১: অনলাইনে আবেদন ও ফরম প্রস্তুত',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ৩. ধাপে ধাপে আবেদন ও প্রাপ্তি প্রক্রিয়া। ধাপ ৩: উপজেলা/থানা নির্বাচন অফিসে উপস্থিতি ও বায়োমেট্রিক প্রদান',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গাইড — ২. প্রয়োজনীয় কাগজপত্র (Documents Required)',
                  'নতুন জাতীয় পরিচয়পত্র (NID) আবেদন গ',
                ].map((label, idx) => (
                  <a
                    key={idx}
                    href="https://services.nidw.gov.bd/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3 py-1 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors"
                  >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <span className="max-w-[240px] truncate">{label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (chatId === '2') {
    return (
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
        <div className="flex justify-end">
          <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
            <p className="text-sm leading-relaxed font-medium">
              Track my e-Passport application status and police verification online.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3.5">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
            <p className="text-sm font-semibold text-neutral-950">
              e-Passport &amp; Police Verification Tracking:
            </p>
            <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Go to <span className="font-medium text-neutral-900">epassport.gov.bd/authorization/application-status</span>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>Enter your <span className="font-medium text-neutral-900">Online Registration ID (OID)</span> or Application ID along with your Date of Birth.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>If the status shows <span className="font-medium text-neutral-900">Police Verification Pending</span>, keep your NID, utility bill, and birth certificate ready for the Special Branch (SB) officer.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
          <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-white/85">
            <MaterialIcon name="mic" size={12} />
            <span>Voice</span>
          </div>
          <p className="text-sm leading-relaxed font-medium">
            ঢাকায় রেস্টুরেন্টের ট্রেড লাইসেন্স করতে কী কী কাগজ লাগবে?
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3.5">
        <Image
          src="/assets/logo/black-icon.svg"
          alt="Vorsha"
          width={26}
          height={26}
          className="h-6.5 w-6.5 shrink-0 mt-1"
        />
        <div className="min-w-0 flex-1 space-y-4 text-neutral-800">
          <div>
            <h2 className="text-base font-semibold text-neutral-950">
              ঢাকায় (DNCC / DSCC) রেস্টুরেন্টের ট্রেড লাইসেন্স করতে প্রয়োজনীয় কাগজপত্র
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              ঢাকা উত্তর বা দক্ষিণ সিটি কর্পোরেশন এলাকায় নতুন রেস্টুরেন্ট চালু করতে নিচের কাগজপত্রগুলো প্রয়োজন হবে:
            </p>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm leading-relaxed text-neutral-700">
            {TRADE_LICENSE_ITEMS.map((item) => (
              <li key={item.title} className="flex items-start gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5e00]" />
                <span>
                  <span className="font-semibold text-neutral-900">{item.title}</span> {item.desc}
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-orange-200/70 bg-orange-50/50 px-3.5 py-2.5 text-xs text-neutral-700">
            <span className="font-semibold text-[#ff5e00]">টিপস:</span> আপনি ঢাকা উত্তর (DNCC) বা ঢাকা দক্ষিণ (DSCC)-এর অনলাইন পোর্টাল থেকেও ই-ট্রেড লাইসেন্সের জন্য আবেদন করতে পারবেন।
          </div>

          <div className="pt-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2.5">
              Sources
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {TRADE_LICENSE_SOURCES.map((source, idx) => (
                <a
                  key={source.label}
                  href={source.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-2.5 rounded-3xl border border-[#ff5e00]/30 bg-orange-50/70 px-3.5 py-2.5 hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[10px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-neutral-900">
                        {source.label}
                      </p>
                      <p className="truncate text-[10px] text-orange-700/75">
                        {source.domain}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#ff5e00] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    ↗
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium text-white/85">
            <MaterialIcon name="mic" size={12} />
            <span>Voice</span>
          </div>
          <p className="text-sm leading-relaxed font-medium">
            এই যে আমার পাসপোর্ট ছবি, ভাড়ার চুক্তিপত্র আর বাকি সব কাগজপত্র অ্যাটাচ করে দিলাম।
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {['Passport_Photo.jpg', 'Rental_Agreement.pdf', 'eTIN_Fire_Docs.pdf'].map((doc) => (
              <span
                key={doc}
                className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
              >
                <MaterialIcon name="attach_file" size={12} />
                <span>{doc}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-3.5">
        <Image
          src="/assets/logo/black-icon.svg"
          alt="Vorsha"
          width={26}
          height={26}
          className="h-6.5 w-6.5 shrink-0 mt-1"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 text-neutral-800">
              <p className="text-sm font-semibold text-neutral-950">
                আপনার সব কাগজপত্র যাচাই করা হয়েছে — Your work is done!
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-neutral-600">
                পাসপোর্ট ছবি, ভাড়ার চুক্তিপত্র এবং আনুষঙ্গিক সব ডকুমেন্ট সফলভাবে যুক্ত হয়েছে। আপনার ঢাকা সিটি কর্পোরেশন (DNCC/DSCC) রেস্টুরেন্ট ট্রেড লাইসেন্সের আবেদন প্রস্তুত।
              </p>
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsPrintMenuOpen((prev) => !prev)}
                aria-label="More options"
                className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
              >
                <span className="text-base leading-none font-bold">⋮</span>
              </button>

              {isPrintMenuOpen && (
                <div className="absolute right-0 mt-1 w-36 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg z-30">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      if (typeof window !== 'undefined') window.print();
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors cursor-pointer"
                  >
                    <span>Print</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
