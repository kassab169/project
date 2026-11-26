'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCobra } from '@/context/CobraContext';

export default function LoginRoutePage() {
  const { user } = useCobra();
  const router = useRouter();

  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user, router]);

  return null;
}
