'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MaterialIcon from './MaterialIcon';

type LanguageOption = 'bilingual' | 'bn' | 'en';
type ViewDensity = 'default' | 'compact' | 'spacious';

export default function SettingsPage() {
  const router = useRouter();

  // Saved state
  const [savedName, setSavedName] = useState('Vorsha Citizen');
  const [savedPhone, setSavedPhone] = useState('01712-345678');
  const [savedLanguage, setSavedLanguage] = useState<LanguageOption>('bilingual');
  const [savedDensity, setSavedDensity] = useState<ViewDensity>('compact');

  // Draft / editable state
  const [displayName, setDisplayName] = useState(savedName);
  const [phoneNumber, setPhoneNumber] = useState(savedPhone);
  const [languageMode, setLanguageMode] = useState<LanguageOption>(savedLanguage);
  const [viewDensity, setViewDensity] = useState<ViewDensity>(savedDensity);
  const [micPermission, setMicPermission] = useState<'granted' | 'prompt' | 'denied'>('granted');

  // Subtle notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Check browser mic permission on mount
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.permissions) {
      navigator.permissions
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .query({ name: 'microphone' as any })
        .then((permissionStatus) => {
          setMicPermission(permissionStatus.state);
          permissionStatus.onchange = () => {
            setMicPermission(permissionStatus.state);
          };
        })
        .catch(() => {
          setMicPermission('prompt');
        });
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2500);
  };

  const handleToggleMic = async () => {
    if (micPermission === 'granted') {
      setMicPermission('denied');
      showToast('Microphone access paused');
      return;
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        setMicPermission('granted');
        showToast('Microphone access granted');
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch {
      setMicPermission('denied');
      showToast('Microphone permission denied');
    }
  };

  const handleCancel = () => {
    setDisplayName(savedName);
    setPhoneNumber(savedPhone);
    setLanguageMode(savedLanguage);
    setViewDensity(savedDensity);
    router.back();
  };

  const handleSaveChanges = () => {
    const cleanedPhone = phoneNumber.trim().replace(/\s+/g, '');
    if (cleanedPhone.length < 10) {
      showToast('Please enter a valid mobile number');
      return;
    }
    setSavedName(displayName.trim() || 'Vorsha Citizen');
    setSavedPhone(cleanedPhone);
    setSavedLanguage(languageMode);
    setSavedDensity(viewDensity);
    showToast('Settings saved');
  };

  const languageOptions: {
    id: LanguageOption;
    label: string;
    sampleTitle: string;
    sampleLines: string[];
    isLightPreview?: boolean;
  }[] = [
    {
      id: 'bilingual',
      label: 'Bilingual (বাংলা + EN)',
      sampleTitle: 'স্বাগতম · Welcome',
      sampleLines: ['Smart NID', 'e-Passport', 'e-TIN'],
    },
    {
      id: 'bn',
      label: 'বাংলা (Bengali)',
      sampleTitle: 'ভরসা সহকারী',
      sampleLines: ['স্মার্ট এনআইডি', 'ই-পাসপোর্ট', 'ভূমি সেবা'],
    },
    {
      id: 'en',
      label: 'English (Official)',
      sampleTitle: 'Vorsha Assistant',
      sampleLines: ['Smart NID', 'e-Passport', 'Land Portal'],
      isLightPreview: true,
    },
  ];

  const densityOptions: {
    id: ViewDensity;
    label: string;
    rowGap: string;
    barHeight: string;
    rows: number;
  }[] = [
    { id: 'default', label: 'Default', rowGap: 'gap-2', barHeight: 'h-2', rows: 4 },
    { id: 'compact', label: 'Compact', rowGap: 'gap-1.5', barHeight: 'h-1.5', rows: 5 },
    { id: 'spacious', label: 'Spacious', rowGap: 'gap-2.5', barHeight: 'h-2.5', rows: 3 },
  ];

  return (
    <div className="min-h-screen w-full bg-[#0c0604] text-white font-sans">
      {/* Subtle Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-white/10 bg-[#1f0b04]/95 px-4 py-2 text-xs font-medium text-orange-200 shadow-xl backdrop-blur-md">
          <MaterialIcon name="check_circle" size={16} className="text-orange-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto w-full max-w-5xl px-6 py-8 sm:px-10 sm:py-10">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white/70 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
              aria-label="Back"
            >
              <MaterialIcon name="chevron_left" size={20} />
            </button>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Settings
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCancel}
              className="rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white/80 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveChanges}
              className="rounded-lg bg-[#ff5e00] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#ea5300] transition-colors active:scale-[0.99] cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </header>

        {/* Settings Sections */}
        <div className="divide-y divide-white/[0.08]">
          {/* Row 1: Citizen Profile */}
          <section className="flex flex-col gap-5 py-7 md:flex-row md:gap-10">
            <div className="md:w-72 shrink-0">
              <h2 className="text-sm font-medium text-white">Citizen profile</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                This will be used to personalize your citizen assistant.
              </p>
            </div>

            <div className="flex-1 max-w-xl space-y-3.5">
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Full name"
                aria-label="Citizen display name"
                className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none focus:border-[#ff5e00]/60 focus:bg-white/[0.06] transition-colors"
              />

              <div className="flex w-full overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] focus-within:border-[#ff5e00]/60 transition-colors">
                <span className="flex items-center border-r border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white/45 select-none">
                  +880
                </span>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="01712-345678"
                  aria-label="Registered phone number"
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 outline-none"
                />
              </div>
            </div>
          </section>

          {/* Row 2: Voice & Microphone */}
          <section className="flex flex-col gap-5 py-7 md:flex-row md:items-center md:gap-10">
            <div className="md:w-72 shrink-0">
              <h2 className="text-sm font-medium text-white">Voice &amp; microphone</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                Manage microphone access for live voice queries.
              </p>
            </div>

            <div className="flex-1 max-w-xl flex items-center gap-4">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border transition-all ${
                  micPermission === 'granted'
                    ? 'border-orange-400/40 bg-gradient-to-br from-[#ff4d00] to-[#ffa000] text-white shadow-[0_0_24px_rgba(255,94,0,0.3)]'
                    : 'border-white/10 bg-white/[0.04] text-white/45'
                }`}
              >
                <MaterialIcon name="mic" size={24} />
              </div>

              <button
                type="button"
                onClick={handleToggleMic}
                className="rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-white/90 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
              >
                {micPermission === 'granted' ? 'Pause microphone' : 'Enable microphone'}
              </button>

              <span className="text-xs text-white/50">
                {micPermission === 'granted' ? 'Active' : 'Paused'}
              </span>
            </div>
          </section>

          {/* Row 3: Language Preference (3-card visual selector) */}
          <section className="flex flex-col gap-5 py-7 md:flex-row md:gap-10">
            <div className="md:w-72 shrink-0">
              <h2 className="text-sm font-medium text-white">Language preference</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                Select your preferred assistant and UI language.
              </p>
            </div>

            <div className="flex-1 max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
              {languageOptions.map((option) => {
                const isSelected = languageMode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setLanguageMode(option.id)}
                    className="group text-left cursor-pointer focus:outline-none"
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl border p-2.5 transition-all ${
                        isSelected
                          ? 'border-white ring-1 ring-white/40 bg-white/[0.06]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      {/* Miniature UI Window Preview */}
                      <div
                        className={`rounded-lg p-2.5 ${
                          option.isLightPreview
                            ? 'bg-neutral-100 text-neutral-900'
                            : 'bg-[#160c08] text-white border border-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-1 mb-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-400/80" />
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
                        </div>
                        <div className="text-[10px] font-semibold truncate mb-1.5">
                          {option.sampleTitle}
                        </div>
                        <div className="space-y-1">
                          {option.sampleLines.map((line) => (
                            <div
                              key={line}
                              className={`rounded px-1.5 py-0.5 text-[9px] truncate ${
                                option.isLightPreview
                                  ? 'bg-neutral-200/80 text-neutral-700'
                                  : 'bg-white/[0.06] text-white/65'
                              }`}
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`mt-2 text-xs font-medium ${
                        isSelected ? 'text-white' : 'text-white/65 group-hover:text-white/90'
                      }`}
                    >
                      {option.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Row 4: Interface View Density (3-card visual selector) */}
          <section className="flex flex-col gap-5 py-7 md:flex-row md:gap-10">
            <div className="md:w-72 shrink-0">
              <h2 className="text-sm font-medium text-white">Interface view</h2>
              <p className="mt-1 text-xs leading-relaxed text-white/50">
                How service lists and results are displayed in the app.
              </p>
            </div>

            <div className="flex-1 max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-4">
              {densityOptions.map((option) => {
                const isSelected = viewDensity === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setViewDensity(option.id)}
                    className="group text-left cursor-pointer focus:outline-none"
                  >
                    <div
                      className={`relative overflow-hidden rounded-xl border p-2.5 transition-all ${
                        isSelected
                          ? 'border-white ring-1 ring-white/40 bg-white/[0.06]'
                          : 'border-white/10 bg-white/[0.02] hover:border-white/25'
                      }`}
                    >
                      {/* Miniature List/Table Preview */}
                      <div className="rounded-lg bg-[#160c08] border border-white/[0.06] p-2.5">
                        <div className="text-[10px] font-medium text-white/80 mb-2">
                          Services
                        </div>
                        <div className={`flex flex-col ${option.rowGap}`}>
                          {Array.from({ length: option.rows }).map((_, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ff5e00]/70" />
                              <span
                                className={`${option.barHeight} flex-1 rounded bg-white/15`}
                              />
                              <span
                                className={`${option.barHeight} w-6 rounded bg-white/10`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`mt-2 text-xs font-medium ${
                        isSelected ? 'text-white' : 'text-white/65 group-hover:text-white/90'
                      }`}
                    >
                      {option.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
