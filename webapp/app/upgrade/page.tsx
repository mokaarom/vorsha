'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import PixelCard from '@/components/PixelCard';
import MaterialIcon from '@/components/MaterialIcon';

interface Plan {
  id: 'free' | 'plus' | 'pro';
  name: string;
  badge?: string;
  priceMonthly: string;
  priceYearly: string;
  description: string;
  features: string[];
  cta: string;
  highlighted?: boolean;
  glowColor: string;
  colors: string[];
  introDelay: number;
}

const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Citizen',
    priceMonthly: '৳0',
    priceYearly: '৳0',
    description: 'Essential government service guidance in Bangla and English.',
    features: [
      'Standard Smart NID & e-Passport guides',
      '10 voice queries per day',
      'Bilingual (বাংলা + English) support',
    ],
    cta: 'Current plan',
    glowColor: '#cbd5e1',
    colors: ['#f8fafc', '#f1f5f9', '#cbd5e1'],
    introDelay: 0,
  },
  {
    id: 'plus',
    name: 'Vorsha Plus',
    badge: 'Most Popular',
    priceMonthly: '৳299',
    priceYearly: '৳249',
    description: 'Unlimited voice & document assistance with priority response.',
    features: [
      'Unlimited voice & chat queries',
      'Document checklist & form pre-fill',
      'Priority e-TIN & Land Khatian tracking',
      'Faster response speed',
    ],
    cta: 'Upgrade to Plus',
    highlighted: true,
    glowColor: '#ff6900',
    colors: ['#fff7ed', '#fdba74', '#ff5e00'],
    introDelay: 120,
  },
  {
    id: 'pro',
    name: 'Civic Pro',
    priceMonthly: '৳799',
    priceYearly: '৳649',
    description: 'Built for legal advisors, offices, and high-volume citizen desks.',
    features: [
      'Everything in Vorsha Plus',
      'Multi-citizen case workspace',
      'Dedicated Bangla & English transcripts',
      'Priority support',
    ],
    cta: 'Upgrade to Pro',
    glowColor: '#ffa000',
    colors: ['#fef3c7', '#fbbf24', '#f97316'],
    introDelay: 240,
  },
];

export default function UpgradePage() {
  const router = useRouter();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden w-full bg-[#0c0604] text-white font-sans flex flex-col">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-6 py-5 sm:px-10 sm:py-6">
        {/* Top Bar */}
        <header className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            aria-label="Back"
          >
            <MaterialIcon name="chevron_left" size={20} />
          </button>

          {/* Billing Toggle */}
          <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setBilling('monthly')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                billing === 'monthly'
                  ? 'bg-white text-black'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBilling('yearly')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                billing === 'yearly'
                  ? 'bg-white text-black'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Yearly <span className="text-orange-500 ml-1">-17%</span>
            </button>
          </div>
        </header>

        {/* Hero */}
        <div className="mt-3 text-center max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Upgrade your Vorsha plan
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-white/60">
            Unlock unlimited voice guidance, document assistance, and priority access across all government services.
          </p>
        </div>

        {/* Plans Grid with PixelCard */}
        <div className="mt-5 mb-2 grid grid-cols-1 md:grid-cols-3 gap-5 place-items-center">
          {PLANS.map((plan) => {
            const price = billing === 'monthly' ? plan.priceMonthly : plan.priceYearly;
            const isSelected = selectedPlan === plan.id;

            return (
              <PixelCard
                key={plan.id}
                colors={plan.colors}
                glowColor={plan.glowColor}
                shape="square"
                origin="center"
                gap={5}
                pixelSize={2.9}
                speed={35}
                revealDuration={600}
                spotlight={0.5}
                glow={0.5}
                opacity={0.35}
                fade={0.7}
                trigger="hover"
                radius={24}
                clickPulse
                intro
                introDelay={plan.introDelay}
                theme="dark"
                className={`w-full max-w-[330px] h-[365px] ${
                  plan.highlighted ? 'ring-1 ring-[#ff5e00]/50' : ''
                }`}
              >
                <div className="flex h-full w-full flex-col justify-between p-5 text-left">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
                      {plan.badge && (
                        <span className="rounded-full bg-[#ff5e00]/20 border border-[#ff5e00]/40 px-2.5 py-0.5 text-[11px] font-medium text-orange-300">
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-bold tracking-tight text-white">
                        {price}
                      </span>
                      <span className="text-xs text-white/50">/ month</span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-white/65">
                      {plan.description}
                    </p>

                    <ul className="mt-5 space-y-2.5">
                      {plan.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2 text-xs text-white/85"
                        >
                          <MaterialIcon
                            name="check_circle"
                            size={15}
                            className={
                              plan.highlighted
                                ? 'text-[#ff5e00] shrink-0 mt-0.5'
                                : 'text-white/50 shrink-0 mt-0.5'
                            }
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan.id)}
                    className={`w-full rounded-xl py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                      plan.id === 'free'
                        ? 'border border-white/15 bg-white/[0.06] text-white/75 hover:bg-white/[0.1]'
                        : plan.highlighted
                          ? 'bg-[#ff5e00] text-white hover:bg-[#ea5300] shadow-[0_0_20px_rgba(255,94,0,0.35)]'
                          : 'bg-white text-black hover:bg-neutral-200'
                    }`}
                  >
                    {isSelected ? 'Selected' : plan.cta}
                  </button>
                </div>
              </PixelCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
