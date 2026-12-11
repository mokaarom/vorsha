'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import HomePage from '@/components/HomePage';

export default function ChatPage() {
  const router = useRouter();

  const handleOpenVoice = (context?: string) => {
    if (context) {
      router.push(`/voice?prompt=${encodeURIComponent(context)}`);
    } else {
      router.push('/voice');
    }
  };

  return <HomePage onOpenVoice={handleOpenVoice} />;
}
