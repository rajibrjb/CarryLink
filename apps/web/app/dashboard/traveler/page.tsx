// apps/web/app/dashboard/traveler/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/auth';

export default function TravelerDashboard() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!user) {
      router.push('/login');
    }
  }, [user, router]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-2xl font-bold text-primary-600">CarryLink</h1>
            <div className="flex gap-4 items-center">
              <Link href="/trips" className="text-gray-700 hover:text-primary-600">
                My Trips
              </Link>
              <Link href="/jobs/me" className="text-gray-700 hover:text-primary-600">
                My Jobs
              </Link>
              <div className="text-sm text-gray-600">{user.fullName}</div>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-3xl font-bold mb-8">Traveler Dashboard</h2>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Link
            href="/trips/new"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <div className="text-3xl mb-3">✈️</div>
            <h3 className="text-xl font-semibold mb-2">Post a Trip</h3>
            <p className="text-gray-600">Share your travel plans and earn money</p>
          </Link>

          <Link
            href="/requests"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <div className="text-3xl mb-3">📦</div>
            <h3 className="text-xl font-semibold mb-2">Browse Requests</h3>
            <p className="text-gray-600">Find items to deliver along your route</p>
          </Link>

          <Link
            href="/jobs/me"
            className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition-shadow"
          >
            <div className="text-3xl mb-3">💼</div>
            <h3 className="text-xl font-semibold mb-2">Active Jobs</h3>
            <p className="text-gray-600">Manage your deliveries</p>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Rating</div>
            <div className="text-3xl font-bold text-primary-600">
              {user.rating.toFixed(1)} ⭐
            </div>
            <div className="text-xs text-gray-500 mt-1">{user.totalReviews} reviews</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Active Trips</div>
            <div className="text-3xl font-bold">0</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Completed Jobs</div>
            <div className="text-3xl font-bold">0</div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="text-sm text-gray-600 mb-1">Total Earned</div>
            <div className="text-3xl font-bold">$0</div>
          </div>
        </div>

        {/* KYC Notice */}
        {user.kycStatus !== 'VERIFIED' && (
          <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-yellow-900 mb-2">
              Complete KYC Verification
            </h3>
            <p className="text-yellow-800 mb-4">
              You need to verify your identity to post trips and accept delivery requests.
            </p>
            <Link
              href="/kyc"
              className="bg-yellow-600 text-white px-6 py-2 rounded-lg hover:bg-yellow-700"
            >
              Start Verification
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
