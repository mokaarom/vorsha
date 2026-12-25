'use client';

import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark';
type ButtonRounded = 'lg' | 'xl' | '2xl' | '3xl' | 'full';
type ButtonSize = 'sm' | 'md' | 'lg';

interface RoundedButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  rounded?: ButtonRounded;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#ff5e00] text-white hover:bg-[#ea5300] shadow-xs',
  secondary: 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50',
  ghost: 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
  dark: 'bg-neutral-900 text-white hover:bg-neutral-800',
};

const ROUNDED_CLASSES: Record<ButtonRounded, string> = {
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
  full: 'rounded-full',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-xs',
  lg: 'px-5 py-2.5 text-sm',
};

export default function RoundedButton({
  variant = 'primary',
  rounded = 'full',
  size = 'sm',
  className = '',
  children,
  ...props
}: RoundedButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center font-medium transition-colors disabled:opacity-60 cursor-pointer ${VARIANT_CLASSES[variant]} ${ROUNDED_CLASSES[rounded]} ${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      {children}
    </button>
  );
}
