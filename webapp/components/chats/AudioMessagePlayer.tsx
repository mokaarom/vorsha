'use client';

import React, { useState } from 'react';
import MaterialIcon from '@/components/MaterialIcon';

interface AudioMessagePlayerProps {
  duration?: string;
  currentTime?: string;
}

const WAVEFORM_HEIGHTS = [35, 65, 90, 50, 80, 45, 70, 95, 60, 40, 75, 55, 85, 45, 65, 35];

export default function AudioMessagePlayer({
  duration = '1:15',
  currentTime = '0:42',
}: AudioMessagePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div className="flex max-w-md items-center gap-3 rounded-3xl border border-[#ff5e00]/30 bg-orange-50/70 px-3.5 py-2.5">
      <button
        type="button"
        onClick={() => setIsPlaying((prev) => !prev)}
        aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ff5e00] text-white shadow-xs hover:bg-[#ea5300] transition-colors cursor-pointer"
      >
        <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} size={20} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 h-5">
          {WAVEFORM_HEIGHTS.map((height, idx) => (
            <span
              key={idx}
              style={{ height: `${height}%` }}
              className={`w-1 rounded-full transition-colors ${
                idx < 6 || isPlaying ? 'bg-[#ff5e00]' : 'bg-orange-200'
              }`}
            />
          ))}
        </div>
      </div>

      <span className="shrink-0 text-[11px] font-medium text-orange-800/80 tabular-nums">
        {isPlaying ? `${currentTime} / ${duration}` : duration}
      </span>
    </div>
  );
}
