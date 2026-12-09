'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/staff');
  }, [router]);

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center space-y-3">
      <div className="mx-auto h-10 w-10 rounded-full border-2 border-caramel border-t-transparent animate-spin" />
      <p className="text-sm opacity-75">Opening Mootku Cafe Staff Portal...</p>
    </div>
  );
}
