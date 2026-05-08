'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Navbar } from '@/components/navbar';
import { KYCReminderBanner } from '@/components/kyc-reminder-banner';

export function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // Only check auth after component is mounted and store has hydrated
    if (!mounted || !hasHydrated) return;

    if (!user) {
      router.push('/login');
    }
  }, [user, hasHydrated, mounted, router]);

  // Show loading spinner until mounted and hydrated
  if (!mounted || !hasHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  // If no user after hydration, don't render anything (redirect will happen)
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <KYCReminderBanner />
      {children}
    </>
  );
}
