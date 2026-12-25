'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';

interface VoiceBarsProps {
  listening?: boolean;
  paused?: boolean;
  level?: number;
  levels?: number[];
}

const BAR_CONFIG = [
  { base: 24, max: 64, speed: 1.0, phase: 0.0 },
  { base: 38, max: 118, speed: 1.25, phase: 0.9 },
  { base: 58, max: 176, speed: 1.45, phase: 1.8 },
  { base: 44, max: 136, speed: 1.15, phase: 2.7 },
  { base: 54, max: 158, speed: 1.35, phase: 3.6 },
  { base: 36, max: 110, speed: 1.2, phase: 4.5 },
  { base: 24, max: 64, speed: 1.05, phase: 5.4 },
];

export default function VoiceBars({
  listening = true,
  paused = false,
  level,
  levels,
}: VoiceBarsProps) {
  const [tick, setTick] = useState(0);
  const [mounted, setMounted] = useState(false);
  const smoothedRef = useRef<number[]>(BAR_CONFIG.map(() => 0.15));

  useEffect(() => {
    setMounted(true);
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setTick((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const barWidth = 18;
  const gap = 14;
  const totalWidth = BAR_CONFIG.length * barWidth + (BAR_CONFIG.length - 1) * gap;
  const containerHeight = 200;

  const bars = BAR_CONFIG.map((bar, idx) => {
    const hasBands = Array.isArray(levels) && levels.length === BAR_CONFIG.length;
    const target =
      paused || !listening
        ? 0.06
        : hasBands
          ? Math.min(1, Math.max(0.12, levels[idx]))
          : typeof level === 'number'
            ? Math.min(1, Math.max(0.12, level))
            : 0.25 + 0.35 * Math.abs(Math.sin(tick * bar.speed * 1.8 + bar.phase));

    const prev = smoothedRef.current[idx] ?? 0.15;
    const next = mounted ? prev + (target - prev) * 0.16 : 0.15;
    if (mounted) {
      smoothedRef.current[idx] = next;
    }

    const outerHeight = bar.base + (bar.max - bar.base) * next;
    const innerHeight = Math.max(18, outerHeight * 0.65);
    const innerOffset =
      paused || !listening
        ? 0
        : Math.sin(tick * bar.speed * 1.5 + bar.phase) * ((outerHeight - innerHeight) * 0.28);

    const x = idx * (barWidth + gap);
    const outerY = (containerHeight - outerHeight) / 2;
    const innerY = (containerHeight - innerHeight) / 2 + innerOffset;

    return { x, outerY, outerHeight, innerY, innerHeight };
  });

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: `${totalWidth}px`, height: `${containerHeight}px` }}
      aria-hidden="true"
    >
      {/* Subtle outer pill tracks */}
      <svg
        width={totalWidth}
        height={containerHeight}
        viewBox={`0 0 ${totalWidth} ${containerHeight}`}
        className="pointer-events-none absolute inset-0"
      >
        <defs>
          <clipPath id="voice-bars-inner-clip">
            {bars.map((b, idx) => (
              <rect
                key={idx}
                x={b.x}
                y={b.innerY}
                width={barWidth}
                height={b.innerHeight}
                rx={barWidth / 2}
                ry={barWidth / 2}
              />
            ))}
          </clipPath>
        </defs>
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={b.x}
            y={b.outerY}
            width={barWidth}
            height={b.outerHeight}
            rx={barWidth / 2}
            ry={barWidth / 2}
            fill="rgba(0, 0, 0, 0.07)"
          />
        ))}
      </svg>

      {/* Single ShaderGradient clipped to the 7 inner voice bars */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden bg-black"
        style={{ clipPath: 'url(#voice-bars-inner-clip)' }}
      >
        <ShaderGradientCanvas
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
          pointerEvents="none"
          pixelDensity={1}
          fov={45}
        >
          <ShaderGradient
            control="props"
            animate="on"
            brightness={1.2}
            cAzimuthAngle={180}
            cDistance={3.6}
            cPolarAngle={90}
            cameraZoom={1}
            color1="#ff5005"
            color2="#db8a3d"
            color3="#e1a04a"
            envPreset="city"
            grain="on"
            lightType="3d"
            positionX={-1.4}
            positionY={0}
            positionZ={0}
            range="disabled"
            rangeEnd={40}
            rangeStart={0}
            reflection={0.1}
            rotationX={0}
            rotationY={10}
            rotationZ={50}
            shader="defaults"
            type="plane"
            uAmplitude={1}
            uDensity={1.3}
            uFrequency={5.5}
            uSpeed={0.4}
            uStrength={4}
            uTime={0}
            wireframe={false}
          />
        </ShaderGradientCanvas>
      </div>
    </div>
  );
}
