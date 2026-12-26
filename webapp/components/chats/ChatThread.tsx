'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import MaterialIcon from '@/components/MaterialIcon';
import AudioMessagePlayer from './AudioMessagePlayer';
import MarkdownMessage from './MarkdownMessage';
import type { ChatMessage, RagSource } from '@/lib/types';

interface ChatThreadProps {
  messages: ChatMessage[];
  isGenerating?: boolean;
  isBn?: boolean;
  onSpeakMessage?: (messageId: string, text: string) => void;
  speakingMessageId?: string | null;
  autoPlayMessageId?: string | null;
}

export default function ChatThread({
  messages,
  isGenerating = false,
  isBn = false,
  onSpeakMessage,
  speakingMessageId = null,
  autoPlayMessageId = null,
}: ChatThreadProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<RagSource | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isGenerating]);

  return (
    <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-4">
      {messages.map((msg) => {
        if (msg.role === 'user') {
          return (
            <div key={msg.id} className="flex justify-end animate-[fadeSlideUp_0.25s_ease-out]">
              <div className="max-w-[85%] sm:max-w-[70%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#ff5e00] to-[#ea5300] px-4 py-3 text-white shadow-sm">
                {msg.inputMode === 'voice' && (
                  <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-white/85">
                    <MaterialIcon name="mic" size={12} />
                    <span>{isBn ? 'ভয়েস' : 'Voice'}</span>
                  </div>
                )}
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {msg.attachments.map((att, idx) => (
                      <span
                        key={`${att.name}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs"
                      >
                        <MaterialIcon name="attach_file" size={12} />
                        <span className="max-w-[180px] truncate">{att.name}</span>
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-sm leading-relaxed font-medium whitespace-pre-wrap break-words">
                  {msg.content}
                </p>
              </div>
            </div>
          );
        }

        const isLoadingAudio = speakingMessageId === msg.id;

        return (
          <div key={msg.id} className="flex items-start gap-3.5 animate-[fadeSlideUp_0.3s_ease-out]">
            <Image
              src="/assets/logo/black-icon.svg"
              alt="Vorsha"
              width={26}
              height={26}
              className="h-6.5 w-6.5 shrink-0 mt-1"
            />

            <div className="min-w-0 flex-1 space-y-3 text-neutral-800">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <MarkdownMessage
                    content={msg.content}
                    sources={msg.sources || []}
                    onSourceClick={(src) => setActiveSource(src)}
                  />
                </div>

                <div className="relative shrink-0 flex items-center gap-1">
                  {onSpeakMessage && msg.content.trim() && (
                    <button
                      type="button"
                      onClick={() => onSpeakMessage(msg.id, msg.content)}
                      disabled={isLoadingAudio}
                      aria-label={isBn ? 'অডিও শুনুন' : 'Listen'}
                      title={isBn ? 'অডিও শুনুন' : 'Listen (local TTS)'}
                      className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-70 ${
                        isLoadingAudio
                          ? 'bg-orange-50 text-[#ff5e00] animate-pulse'
                          : 'text-neutral-500 hover:bg-orange-50 hover:text-[#ff5e00]'
                      }`}
                    >
                      <MaterialIcon name="volume_up" size={17} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpenMenuId((cur) => (cur === msg.id ? null : msg.id))}
                    aria-label="More options"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 transition-colors cursor-pointer"
                  >
                    <span className="text-base leading-none font-bold">⋮</span>
                  </button>

                  {openMenuId === msg.id && (
                    <div className="absolute right-0 top-9 w-36 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          navigator.clipboard?.writeText(msg.content).catch(() => {});
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors cursor-pointer"
                      >
                        <span>{isBn ? 'কপি করুন' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenuId(null);
                          if (typeof window !== 'undefined') window.print();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 transition-colors cursor-pointer"
                      >
                        <span>{isBn ? 'প্রিন্ট' : 'Print'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {msg.audioUrl && (
                <AudioMessagePlayer
                  src={msg.audioUrl}
                  autoPlay={msg.id === autoPlayMessageId}
                />
              )}

              {msg.sources && msg.sources.length > 0 && (
                <div className="pt-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
                    {isBn ? 'তথ্যসূত্র (লোকাল RAG)' : 'Sources (Local RAG)'}
                  </p>
                  <div className="relative w-full">
                    <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-white to-transparent" />
                    <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-white to-transparent" />
                    <div className="flex flex-nowrap overflow-x-auto no-scrollbar gap-2 px-1 pb-1">
                      {msg.sources.map((src, idx) => (
                        <button
                          key={`${src.id}-${idx}`}
                          type="button"
                          onClick={() => setActiveSource(src)}
                          className="group inline-flex shrink-0 items-center gap-2 rounded-full border border-[#ff5e00]/30 bg-orange-50/70 px-3.5 py-1.5 text-[11px] font-medium text-neutral-800 whitespace-nowrap hover:border-[#ff5e00]/60 hover:bg-orange-100/70 transition-colors cursor-pointer"
                        >
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-[9px] font-semibold text-white">
                            {idx + 1}
                          </span>
                          <span className="max-w-[220px] truncate">{src.title}</span>
                          {src.page ? (
                            <span className="text-[10px] text-orange-700/80">p.{src.page}</span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {isGenerating && (
        <div className="flex items-start gap-3.5 animate-[fadeSlideUp_0.25s_ease-out]">
          <Image
            src="/assets/logo/black-icon.svg"
            alt="Vorsha"
            width={26}
            height={26}
            className="h-6.5 w-6.5 shrink-0 mt-1"
          />
          <div className="flex items-center gap-1.5 py-2.5">
            <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce [animation-delay:-0.3s]" />
            <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce [animation-delay:-0.15s]" />
            <span className="h-2 w-2 rounded-full bg-[#ff5e00] animate-bounce" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />

      {/* Local RAG Source Excerpt Preview Modal */}
      {activeSource && (
        <div
          onClick={() => setActiveSource(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-2xl animate-[fadeSlideUp_0.2s_ease-out]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-950">{activeSource.title}</h3>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  {[
                    activeSource.sourceFile,
                    activeSource.section,
                    activeSource.page ? `Page ${activeSource.page}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSource(null)}
                aria-label="Close source"
                className="flex h-7 w-7 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 cursor-pointer"
              >
                <MaterialIcon name="close" size={16} />
              </button>
            </div>
            <div className="mt-4 max-h-64 overflow-y-auto no-scrollbar rounded-2xl border border-orange-200/70 bg-orange-50/40 p-4 text-xs leading-relaxed text-neutral-700 whitespace-pre-wrap">
              {activeSource.excerpt}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
