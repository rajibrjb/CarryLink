'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { AuthLayout } from '@/components/auth-layout';

interface Request {
  id: string;
  senderId: string;
  sender: {
    fullName: string;
    rating: number;
    totalReviews: number;
  };
  originCity: string;
  originCountry: string;
  destCity: string;
  destCountry: string;
  neededByDate: string;
  itemCategory: string;
  itemDescription: string;
  weightKg: number;
  offeredPrice: number;
  currency: string;
  status: string;
}

export default function RequestsPage() {
  const router = useRouter();
  const [search, setSearch] = useState({ origin: '', destination: '' });

  const { data: requests, isLoading } = useQuery({
    queryKey: ['requests', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.origin) params.append('origin', search.origin);
      if (search.destination) params.append('destination', search.destination);
      const response = await api.get(`/requests?${params.toString()}`);
      return response.data;
    },
  });

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Browse Delivery Requests</h1>
          <p className="mt-2 text-gray-600">
            Find delivery requests you can fulfill during your travels
          </p>
        </div>

        {/* Search Filters */}
        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Origin
              </label>
              <input
                type="text"
                placeholder="e.g., New York"
                value={search.origin}
                onChange={(e) => setSearch({ ...search, origin: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Destination
              </label>
              <input
                type="text"
                placeholder="e.g., London"
                value={search.destination}
                onChange={(e) => setSearch({ ...search, destination: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => router.push('/requests/new')}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white"
              >
                Post New Request
              </Button>
            </div>
          </div>
        </Card>

        {/* Requests Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : requests && requests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {requests.map((request: Request) => (
              <Card
                key={request.id}
                className="hover:shadow-lg transition-shadow cursor-pointer"
                onClick={() => router.push(`/requests/${request.id}`)}
              >
                <div className="p-6">
                  {/* Route */}
                  <div className="mb-4">
                    <div className="flex items-center text-lg font-semibold text-gray-900">
                      <span>{request.originCity}</span>
                      <svg
                        className="w-5 h-5 mx-2 text-gray-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                      <span>{request.destCity}</span>
                    </div>
                  </div>

                  {/* Item Info */}
                  <div className="mb-4">
                    <div className="text-sm font-medium text-gray-500">Item</div>
                    <div className="mt-1 text-gray-900">{request.itemCategory}</div>
                    <div className="mt-1 text-sm text-gray-600 line-clamp-2">
                      {request.itemDescription}
                    </div>
                  </div>

                  {/* Needed By Date */}
                  <div className="mb-4 text-sm text-gray-600">
                    <div>Needed by: {formatDate(request.neededByDate)}</div>
                  </div>

                  {/* Sender Info */}
                  <div className="mb-4 flex items-center">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 font-semibold">
                      {request.sender.fullName.charAt(0)}
                    </div>
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">
                        {request.sender.fullName}
                      </div>
                      <div className="text-sm text-gray-500">
                        ⭐ {request.sender.rating.toFixed(1)} ({request.sender.totalReviews} reviews)
                      </div>
                    </div>
                  </div>

                  {/* Weight & Price */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <div className="text-sm text-gray-600">
                      {request.weightKg}kg
                    </div>
                    <div className="text-lg font-bold text-green-600">
                      {formatCurrency(request.offeredPrice)}
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="mt-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        request.status === 'OPEN'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <p className="text-gray-500">No requests found. Try adjusting your search.</p>
          </Card>
        )}
        </div>
      </div>
    </AuthLayout>
  );
}
