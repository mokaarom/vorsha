'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function VoiceRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/chats?view=voice');
  }, [router]);

  return null;
}
