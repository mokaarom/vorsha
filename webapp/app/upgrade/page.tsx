'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function UpgradeRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/chats?view=upgrades');
  }, [router]);

  return null;
}
