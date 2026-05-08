'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter, useParams } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { JobOffersList } from '@/components/requests/job-offers-list';

export default function RequestDetailPage() {
  const router = useRouter();
  const params = useParams();
  const user = useAuthStore((state) => state.user);
  const requestId = params.id as string;
  const queryClient = useQueryClient();

  const [showOfferModal, setShowOfferModal] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [offeredPrice, setOfferedPrice] = useState('');

  const { data: request, isLoading } = useQuery({
    queryKey: ['request', requestId],
    queryFn: async () => {
      const response = await api.get(`/requests/${requestId}`);
      return unwrapApiData(response.data);
    },
    enabled: !!requestId,
  });

  const isOwnRequest = user?.id === request?.senderId;

  // Fetch user's matching trips
  const { data: myTrips = [] } = useQuery({
    queryKey: ['my-trips-matching', request?.pickupCity, request?.dropoffCity],
    queryFn: async () => {
      if (!request) return [];
      const response = await api.get('/trips/my', {
        params: {
          status: 'ACTIVE',
        },
      });
      const trips = unwrapApiData(response.data);
      // Filter trips that match the request route
      return trips.filter((trip: any) =>
        trip.originCity === request.pickupCity &&
        trip.destCity === request.dropoffCity
      );
    },
    enabled: !!request && !isOwnRequest,
  });

  const createJobMutation = useMutation({
    mutationFn: async (data: { tripId: string; requestId: string; agreedPrice: number }) => {
      const res = await api.post('/jobs', data);
      return unwrapApiData(res.data);
    },
    onSuccess: (data) => {
      alert('Job offer created successfully! The sender will be notified.');
      setShowOfferModal(false);
      queryClient.invalidateQueries({ queryKey: ['request', requestId] });
      router.push('/jobs');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message;
      alert(Array.isArray(message) ? message.join(', ') : message || 'Failed to create job offer');
    },
  });

  const handleCreateOffer = () => {
    if (!selectedTripId) {
      alert('Please select a trip');
      return;
    }
    if (!offeredPrice || Number(offeredPrice) <= 0) {
      alert('Please enter a valid price');
      return;
    }
    createJobMutation.mutate({
      tripId: selectedTripId,
      requestId: requestId,
      agreedPrice: Number(offeredPrice),
    });
  };

  if (isLoading) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </AuthLayout>
    );
  }

  if (!request) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <Card className="p-8 text-center">
            <p className="text-gray-500">Request not found</p>
          </Card>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-6">
            <Button
              onClick={() => router.back()}
              className="mb-4 bg-gray-200 text-gray-700 hover:bg-gray-300"
            >
              ← Back
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">
              {request.pickupCity} → {request.dropoffCity}
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Request Details */}
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Request Details
                </h2>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-gray-500">Pickup</div>
                      <div className="mt-1 text-lg text-gray-900">
                        {request.pickupCity}, {request.pickupCountry}
                      </div>
                      {request.pickupAddress && (
                        <div className="text-sm text-gray-600">{request.pickupAddress}</div>
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-500">
                        Dropoff
                      </div>
                      <div className="mt-1 text-lg text-gray-900">
                        {request.dropoffCity}, {request.dropoffCountry}
                      </div>
                      {request.dropoffAddress && (
                        <div className="text-sm text-gray-600">{request.dropoffAddress}</div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-medium text-gray-500">Item</div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {request.itemTitle}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      Category: {request.itemCategory}
                    </div>
                    {request.itemDescription && (
                      <div className="mt-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700">
                        {request.itemDescription}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm font-medium text-gray-500">
                        Weight
                      </div>
                      <div className="mt-1 text-gray-900">
                        {request.weightKg} kg
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-500">
                        Needed By
                      </div>
                      <div className="mt-1 text-gray-900">
                        {formatDate(request.neededBy)}
                      </div>
                    </div>
                  </div>

                  {request.budget && (
                    <div>
                      <div className="text-sm font-medium text-gray-500">Budget</div>
                      <div className="mt-1 text-2xl font-bold text-green-600">
                        {formatCurrency(request.budget)}
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="text-sm font-medium text-gray-500">Status</div>
                    <span
                      className={`inline-flex items-center mt-2 px-3 py-1 rounded-full text-sm font-medium ${
                        request.status === 'OPEN'
                          ? 'bg-green-100 text-green-800'
                          : request.status === 'MATCHED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {request.status}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Job Offers (only visible to request owner) */}
              {isOwnRequest && (
                <JobOffersList requestId={requestId} />
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Sender Info */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Sender
                </h3>
                <div className="flex items-center mb-4">
                  <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 text-2xl font-semibold">
                    {request.sender.fullName.charAt(0)}
                  </div>
                  <div className="ml-4">
                    <div className="font-medium text-gray-900">
                      {request.sender.fullName}
                    </div>
                    <div className="text-sm text-gray-500">
                      ⭐ {request.sender.rating.toFixed(1)} ({request.sender.totalReviews}{' '}
                      reviews)
                    </div>
                  </div>
                </div>

                {!isOwnRequest && request.status === 'OPEN' && (
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-700"
                    onClick={() => setShowOfferModal(true)}
                  >
                    Offer to Deliver
                  </Button>
                )}

                {isOwnRequest && (
                  <div className="text-sm text-gray-500 text-center">
                    This is your request
                  </div>
                )}
              </Card>

              {/* Info */}
              <Card className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Important Info
                </h3>
                <div className="space-y-3 text-sm text-gray-600">
                  <div>
                    <strong>Platform Fee:</strong> 15% of the budget
                  </div>
                  <div>
                    <strong>Payment:</strong> Held in escrow until delivery confirmation
                  </div>
                  <div>
                    <strong>Insurance:</strong> Available for high-value items
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>

        {/* Offer Modal - Compact Popup */}
        {showOfferModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md shadow-2xl">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Make an Offer</h2>
                  <p className="text-xs text-gray-500 mt-1">Offer to deliver this item</p>
                </div>
                <button
                  onClick={() => {
                    setShowOfferModal(false);
                    setSelectedTripId('');
                    setOfferedPrice('');
                  }}
                  className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                >
                  ✕
                </button>
              </div>

              {/* Modal Content */}
              <div className="px-6 py-5 space-y-4">
                {myTrips.length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-sm text-gray-600 mb-4">
                      You don't have active trips matching this route
                    </p>
                    <Button
                      onClick={() => {
                        setShowOfferModal(false);
                        router.push('/trips/new');
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      Create a Trip
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Trip Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Your Trip
                      </label>
                      <select
                        value={selectedTripId}
                        onChange={(e) => setSelectedTripId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Choose a trip...</option>
                        {myTrips.map((trip: any) => (
                          <option key={trip.id} value={trip.id}>
                            {trip.originCity} → {trip.destCity} | {formatDate(trip.departureDate)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Price Input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Offered Price (USD)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={offeredPrice}
                        onChange={(e) => setOfferedPrice(e.target.value)}
                        placeholder={request.budget ? `Budget: ${request.budget}` : 'Enter price'}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    {/* Pricing Breakdown */}
                    {offeredPrice && Number(offeredPrice) > 0 && (
                      <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1 border border-gray-200">
                        <div className="flex justify-between text-gray-700">
                          <span>Your Price:</span>
                          <span className="font-medium">{formatCurrency(Number(offeredPrice))}</span>
                        </div>
                        <div className="flex justify-between text-gray-600">
                          <span className="text-xs">Platform Fee (15%):</span>
                          <span className="text-xs">-{formatCurrency(Number(offeredPrice) * 0.15)}</span>
                        </div>
                        <div className="border-t border-gray-300 pt-1 flex justify-between text-green-700 font-semibold">
                          <span>You Receive:</span>
                          <span>{formatCurrency(Number(offeredPrice) * 0.85)}</span>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex gap-2">
                <Button
                  onClick={() => {
                    setShowOfferModal(false);
                    setSelectedTripId('');
                    setOfferedPrice('');
                  }}
                  className="flex-1 bg-gray-200 text-gray-700 hover:bg-gray-300"
                >
                  Cancel
                </Button>
                {myTrips.length > 0 && (
                  <Button
                    onClick={handleCreateOffer}
                    disabled={createJobMutation.isPending || !selectedTripId || !offeredPrice}
                    className="flex-1 bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {createJobMutation.isPending ? 'Sending...' : 'Send Offer'}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
