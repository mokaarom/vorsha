'use client';

import React from 'react';

type InputRounded = 'xl' | '2xl' | '3xl' | 'full';

interface RoundedInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  prefix?: string;
  rounded?: InputRounded;
}

const ROUNDED_CLASSES: Record<InputRounded, string> = {
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
  full: 'rounded-full',
};

export default function RoundedInput({
  prefix,
  rounded = 'full',
  className = '',
  ...props
}: RoundedInputProps) {
  if (prefix) {
    return (
      <div
        className={`flex overflow-hidden border border-neutral-200 bg-neutral-50 focus-within:border-[#ff5e00] transition-colors ${ROUNDED_CLASSES[rounded]} ${className}`.trim()}
      >
        <span className="border-r border-neutral-200 bg-neutral-100 px-4 py-2.5 text-xs text-neutral-500 select-none">
          {prefix}
        </span>
        <input
          {...props}
          className="w-full bg-transparent px-4 py-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 outline-none"
        />
      </div>
    );
  }

  return (
    <input
      {...props}
      className={`w-full border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 outline-none focus:border-[#ff5e00] transition-colors ${ROUNDED_CLASSES[rounded]} ${className}`.trim()}
    />
  );
}
