'use client';

import React, { useRef } from 'react';
import MaterialIcon from '@/components/MaterialIcon';
import type { ChatAttachment } from '@/lib/types';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onVoiceClick: () => void;
  onStop?: () => void;
  isGenerating?: boolean;
  attachments?: ChatAttachment[];
  onAddAttachment?: (attachment: ChatAttachment) => void;
  onRemoveAttachment?: (index: number) => void;
  placeholder?: string;
}

export default function ChatComposer({
  value,
  onChange,
  onSubmit,
  onVoiceClick,
  onStop,
  isGenerating = false,
  attachments = [],
  onAddAttachment,
  onRemoveAttachment,
  placeholder = 'Ask a follow-up...',
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isGenerating) {
      e.preventDefault();
      onSubmit();
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onAddAttachment) return;

    let extractedText: string | undefined;
    if (
      file.type.startsWith('text/') ||
      /\.(txt|md|csv|json)$/i.test(file.name)
    ) {
      try {
        extractedText = (await file.text()).slice(0, 6000);
      } catch {
        extractedText = undefined;
      }
    }

    onAddAttachment({
      name: file.name,
      type: file.type || 'application/octet-stream',
      size: file.size,
      extractedText,
    });
  };

  return (
    <div className="mt-2 shrink-0 w-full">
      {attachments.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5 px-2">
          {attachments.map((att, idx) => (
            <span
              key={`${att.name}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50 px-3 py-1 text-[11px] font-medium text-neutral-800"
            >
              <MaterialIcon name="attach_file" size={12} className="text-[#ff5e00]" />
              <span className="max-w-[180px] truncate">{att.name}</span>
              {onRemoveAttachment && (
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(idx)}
                  aria-label={`Remove ${att.name}`}
                  className="text-neutral-400 hover:text-neutral-800 cursor-pointer"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      <div className="w-full rounded-full border border-neutral-200/90 bg-white px-3.5 py-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.06)] focus-within:border-neutral-300 transition-all duration-300 animate-[morphComposer_0.38s_cubic-bezier(0.22,1,0.36,1)]">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,.csv,.pdf,.docx,.png,.jpg,.jpeg"
            onChange={handleFilePick}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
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
            disabled={isGenerating}
            placeholder={placeholder}
            className="w-full bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={onVoiceClick}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
            aria-label="Voice mode"
          >
            <MaterialIcon name="mic" size={18} />
          </button>

          {isGenerating && onStop ? (
            <button
              type="button"
              onClick={onStop}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-white hover:bg-[#ea5300] cursor-pointer"
              aria-label="Stop generating"
              title="Stop"
            >
              <span className="h-2.5 w-2.5 rounded-[2px] bg-white" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              disabled={isGenerating}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              aria-label="Send"
            >
              <MaterialIcon name="arrow_upward" size={17} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
