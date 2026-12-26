'use client';

import React, { useEffect, useRef, useState } from 'react';
import MaterialIcon from '@/components/MaterialIcon';

interface AudioMessagePlayerProps {
  src?: string;
  autoPlay?: boolean;
  onEnded?: () => void;
}

const WAVEFORM_HEIGHTS = [35, 65, 90, 50, 80, 45, 70, 95, 60, 40, 75, 55, 85, 45, 65, 35];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function AudioMessagePlayer({ src, autoPlay = false, onEnded }: AudioMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (!audio || !src) return;
    audio.load();
    if (autoPlay) {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }, [src, autoPlay]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="flex max-w-md items-center gap-3 rounded-3xl border border-[#ff5e00]/30 bg-orange-50/70 px-3.5 py-2.5">
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
            onEnded?.();
          }}
        />
      )}

      <button
        type="button"
        onClick={togglePlay}
        disabled={!src}
        aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-white shadow-xs hover:bg-[#ea5300] disabled:opacity-40 transition-colors cursor-pointer"
      >
        <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} size={20} />
      </button>

      <div
        className="min-w-0 flex-1 cursor-pointer"
        onClick={(e) => {
          const audio = audioRef.current;
          if (!audio || !duration) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
          audio.currentTime = ratio * duration;
          setCurrentTime(audio.currentTime);
        }}
      >
        <div className="flex items-center gap-1 h-5">
          {WAVEFORM_HEIGHTS.map((height, idx) => {
            const filled = idx / WAVEFORM_HEIGHTS.length <= progress;
            return (
              <span
                key={idx}
                style={{ height: `${height}%` }}
                className={`w-1 rounded-full transition-colors ${
                  filled ? 'bg-[#ff5e00]' : 'bg-orange-200'
                }`}
              />
            );
          })}
        </div>
      </div>

      <span className="shrink-0 text-[11px] font-medium text-orange-800/80 tabular-nums">
        {duration > 0 ? `${formatTime(currentTime)} / ${formatTime(duration)}` : '0:00'}
      </span>
    </div>
  );
}
