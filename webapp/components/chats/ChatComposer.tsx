'use client';

import React from 'react';
import MaterialIcon from '@/components/MaterialIcon';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onVoiceClick: () => void;
  placeholder?: string;
}

export default function ChatComposer({
  value,
  onChange,
  onSubmit,
  onVoiceClick,
  placeholder = 'Ask a follow-up...',
}: ChatComposerProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <div className="mt-2 shrink-0 w-full rounded-full border border-neutral-200/90 bg-white px-3.5 py-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.06)] focus-within:border-neutral-300 transition-all duration-300 animate-[morphComposer_0.38s_cubic-bezier(0.22,1,0.36,1)]">
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
          title="Attach document"
          aria-label="Attach document"
        >
          <MaterialIcon name="add" size={18} />
        </button>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 outline-none"
        />

        <button
          type="button"
          onClick={onVoiceClick}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
          aria-label="Voice mode"
        >
          <MaterialIcon name="mic" size={18} />
        </button>

        <button
          type="button"
          onClick={onSubmit}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white hover:bg-neutral-800 cursor-pointer"
          aria-label="Send"
        >
          <MaterialIcon name="arrow_upward" size={17} />
        </button>
      </div>
    </div>
  );
}
