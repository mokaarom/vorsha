'use client';

import React, { useState } from 'react';
import PixelCard from '@/components/PixelCard';
import MaterialIcon from '@/components/MaterialIcon';
import Button from '@/components/ui/Button';

interface UpgradePanelProps {
  onBack: () => void;
  isBn?: boolean;
}

export default function UpgradePanel({ onBack, isBn = false }: UpgradePanelProps) {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);

  const plans = [
    {
      id: 'free',
      name: isBn ? 'নাগরিক' : 'Citizen',
      price: '৳০',
      priceEn: '৳0',
      desc: isBn ? 'প্রয়োজনীয় সরকারি সেবার নির্দেশিকা।' : 'Essential government service guidance.',
      features: isBn
        ? [
        'স্মার্ট NID ও ই-পাসপোর্ট গাইড',
        'প্রতিদিন ১০টি ভয়েস প্রশ্ন',
        'দ্বিভাষিক (বাংলা + ইংরেজি) সহায়তা',
        'সরকারি পোর্টাল সরাসরি লিংক',
        'মৌলিক ডকুমেন্ট চেকলিস্ট',
      ]
      : [
        'Smart NID & e-Passport guides',
        '10 voice queries / day',
        'Bilingual support',
        'Direct govt portal links',
        'Basic document checklist',
      ],
    cta: isBn ? 'বর্তমান প্ল্যান' : 'Current plan',
    glowColor: '#71717a',
    colors: ['#18181b', '#52525b', '#a1a1aa'],
    },
{
  id: 'plus',
    name: isBn ? 'ভরসা প্লাস' : 'Vorsha Plus',
      badge: isBn ? 'জনপ্রিয়' : 'Popular',
        price: billing === 'monthly' ? (isBn ? '৳২৯৯' : '৳299') : isBn ? '৳২৪৯' : '৳249',
          desc: isBn ? 'সীমাহীন ভয়েস ও ডকুমেন্ট সহায়তা।' : 'Unlimited voice & document assistance.',
            features: isBn
        ? [
                'সীমাহীন ভয়েস ও চ্যাট',
                'ফরম পূরণের চেকলিস্ট',
                'অগ্রাধিকার e-TIN ট্র্যাকিং',
                'অডিও ও ডকুমেন্ট সারাংশ',
                'দ্রুত রেসপন্স ও সেভড হিস্ট্রি',
              ]
                : [
                  'Unlimited voice & chat',
                  'Form pre-fill checklist',
                  'Priority e-TIN tracking',
                  'Audio & document summaries',
                  'Faster responses & saved history',
                ],
              cta: isBn ? 'প্লাস-এ আপগ্রেড করুন' : 'Upgrade to Plus',
                highlighted: true,
                  glowColor: '#ff6900',
                    colors: ['#ff5e00', '#fb923c', '#ea580c'],
    },
{
  id: 'pro',
    name: isBn ? 'সিভিক প্রো' : 'Civic Pro',
      price: billing === 'monthly' ? (isBn ? '৳৭৯৯' : '৳799') : isBn ? '৳৬৪৯' : '৳649',
        desc: isBn ? 'আইনজীবী ও নাগরিক সেবা ডেস্কের জন্য।' : 'For legal advisors & citizen desks.',
          features: isBn
        ? [
              'প্লাস প্ল্যানের সব সুবিধা',
              'মাল্টি-সিটিজেন ওয়ার্কস্পেস',
              'অগ্রাধিকার সাপোর্ট',
              'আইনি চুক্তি ও দলিল বিশ্লেষণ',
              'প্রিন্ট ও এক্সপোর্ট রিপোর্ট',
            ]
              : [
                'Everything in Plus',
                'Multi-citizen workspace',
                'Priority support',
                'Legal agreement & deed analysis',
                'Print & export reports',
              ],
            cta: isBn ? 'প্রো-তে আপগ্রেড করুন' : 'Upgrade to Pro',
              glowColor: '#ffa000',
                colors: ['#ea580c', '#f59e0b', '#d97706'],
    },
  ];

return (
  <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-8 flex flex-col justify-center overflow-y-auto no-scrollbar">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-neutral-900">
          {isBn ? 'আপনার ভরসা প্ল্যান আপগ্রেড করুন' : 'Upgrade your Vorsha plan'}
        </h1>
        <p className="text-xs text-neutral-500 mt-0.5">
          {isBn
            ? 'সীমাহীন ভয়েস নির্দেশিকা এবং অগ্রাধিকার সরকারি সেবা ট্র্যাকিং আনলক করুন।'
            : 'Unlock unlimited voice guidance and priority government service tracking.'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <div className="inline-flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-0.5">
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${billing === 'monthly' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600'
              }`}
          >
            {isBn ? 'মাসিক' : 'Monthly'}
          </button>
          <button
            type="button"
            onClick={() => setBilling('yearly')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${billing === 'yearly' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-600'
              }`}
          >
            {isBn ? 'বার্ষিক' : 'Yearly'} <span className="text-orange-600">-17%</span>
          </button>
        </div>
      </div>
    </div>

    <div className="flex flex-nowrap overflow-x-auto no-scrollbar snap-x snap-mandatory gap-4 pb-2 md:grid md:grid-cols-3 md:place-items-center">
      {plans.map((plan) => (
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
          glow={0.4}
          opacity={0.25}
          fade={0.7}
          trigger="hover"
          radius={20}
          clickPulse
          intro
          theme="light"
          >
            <div className="flex h-full w-full flex-col justify-between p-5 text-left">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-neutral-900">{plan.name}</h2>
                  {plan.badge && (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-neutral-900">{plan.price}</span>
                  <span className="text-[11px] text-neutral-500">/ month</span>
                </div>
                <p className="mt-1.5 text-[11px] text-neutral-600">{plan.desc}</p>
                <ul className="mt-3.5 space-y-1.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-1.5 text-[11px] text-neutral-700">
                      <MaterialIcon
                        name="check_circle"
                        size={14}
                        className={plan.highlighted ? 'text-[#ff5e00]' : 'text-neutral-400'}
                      />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (plan.id !== 'free') {
                    setShowPremiumModal(true);
                  } else {
                    setSelectedPlan(plan.id);
                  }
                }}
                className={`w-full rounded-xl py-2 text-xs font-semibold transition-all cursor-pointer ${
                  plan.id === 'free'
            ? 'border border-neutral-200 bg-neutral-100 text-neutral-600'
            : plan.highlighted
              ? 'bg-[#ff5e00] text-white hover:bg-[#ea5300]'
              : 'bg-neutral-900 text-white hover:bg-neutral-800'
          }`}
              >
                {selectedPlan === plan.id ? 'Selected' : plan.cta}
              </button>
            </div>
          </PixelCard>
        ))}
      </div>

      {showPremiumModal && (
        <div
          onClick={() => setShowPremiumModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 text-center text-neutral-900 shadow-2xl animate-[fadeSlideUp_0.2s_ease-out]"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-orange-100 text-[#ff5e00]">
              <MaterialIcon name="auto_awesome" size={22} />
            </div>
            <h3 className="mt-3 text-base font-semibold text-neutral-950">
              {isBn ? 'শীঘ্রই আসছে' : 'Coming Soon'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">
              {isBn
                ? 'আমরা এখনো আমাদের প্রিমিয়াম সেবা চালু করিনি। সাথেই থাকুন!'
                : 'We have not launched our premium products yet. Stay tuned!'}
            </p>
            <Button
              type="button"
              variant="primary"
              rounded="full"
              size="md"
              onClick={() => setShowPremiumModal(false)}
              className="mt-5 w-full"
            >
              {isBn ? 'বন্ধ করুন' : 'Close'}
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
