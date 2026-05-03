'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter, useParams } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';

export default function TripDetailPage() {
  const router = useRouter();
  const params = useParams();
  const user = useAuthStore((state) => state.user);
  const tripId = params.id as string;

  const { data: trip, isLoading } = useQuery({
    queryKey: ['trip', tripId],
    queryFn: async () => {
      const response = await api.get(`/trips/${tripId}`);
      return response.data;
    },
    enabled: !!tripId,
  });

  // Fetch matching requests for this trip (only if trip owner)
  const { data: matchingRequests = [] } = useQuery({
    queryKey: ['matching-requests', trip?.originCity, trip?.destCity],
    queryFn: async () => {
      if (!trip) return [];
      const response = await api.get('/requests', {
        params: {
          pickupCity: trip.originCity,
          dropoffCity: trip.destCity,
          status: 'OPEN',
        },
      });
      return response.data;
    },
    enabled: !!trip && user?.id === trip.travelerId,
  });

  if (isLoading) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </AuthLayout>
    );
  }

  if (!trip) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <Card className="p-8 text-center">
            <p className="text-gray-500">Trip not found</p>
          </Card>
        </div>
      </AuthLayout>
    );
  }

  const isOwnTrip = user?.id === trip.travelerId;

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
            {trip.originCity} → {trip.destCity}
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Trip Details */}
            <Card className="p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Trip Details
              </h2>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-gray-500">Origin</div>
                    <div className="mt-1 text-lg text-gray-900">
                      {trip.originCity}, {trip.originCountry}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Destination
                    </div>
                    <div className="mt-1 text-lg text-gray-900">
                      {trip.destCity}, {trip.destCountry}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Departure Date
                    </div>
                    <div className="mt-1 text-gray-900">
                      {formatDate(trip.departureDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Arrival Date
                    </div>
                    <div className="mt-1 text-gray-900">
                      {formatDate(trip.arrivalDate)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Available Capacity
                    </div>
                    <div className="mt-1 text-lg font-semibold text-gray-900">
                      {trip.remainingKg} kg / {trip.capacityKg} kg
                    </div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-500">
                      Price per Kg
                    </div>
                    <div className="mt-1 text-lg font-semibold text-blue-600">
                      {formatCurrency(trip.pricePerKg)}/kg
                    </div>
                  </div>
                </div>

                {trip.blockedCategories && trip.blockedCategories.length > 0 && (
                  <div>
                    <div className="text-sm font-medium text-gray-500 mb-2">
                      Blocked Categories
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {trip.blockedCategories.map((type: string) => (
                        <span
                          key={type}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800"
                        >
                          🚫 {type}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {trip.notes && (
                  <div>
                    <div className="text-sm font-medium text-gray-500 mb-2">
                      Notes
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-700">
                      {trip.notes}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-sm font-medium text-gray-500">Status</div>
                  <span
                    className={`inline-flex items-center mt-2 px-3 py-1 rounded-full text-sm font-medium ${
                      trip.status === 'ACTIVE'
                        ? 'bg-green-100 text-green-800'
                        : trip.status === 'COMPLETED'
                        ? 'bg-gray-100 text-gray-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {trip.status}
                  </span>
                </div>
              </div>
            </Card>

            {/* Matching Requests (Only for trip owner) */}
            {isOwnTrip && matchingRequests.length > 0 && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Matching Delivery Requests ({matchingRequests.length})
                </h2>
                <p className="text-sm text-gray-600 mb-4">
                  These requests match your trip route. You can create offers to deliver them.
                </p>
                <div className="space-y-4">
                  {matchingRequests.map((request: any) => (
                    <div
                      key={request.id}
                      className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">{request.itemTitle}</h3>
                          <p className="text-sm text-gray-600 mt-1">
                            {request.pickupCity} → {request.dropoffCity}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-semibold text-green-600">
                            {formatCurrency(request.budget)}
                          </div>
                          <div className="text-xs text-gray-500">{request.weightKg} kg</div>
                        </div>
                      </div>

                      {request.itemDescription && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {request.itemDescription}
                        </p>
                      )}

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded">
                            {request.itemCategory}
                          </span>
                          <span>
                            Needed by: {formatDate(request.neededBy)}
                          </span>
                        </div>
                        <Button
                          onClick={() => router.push(`/requests/${request.id}`)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-4 py-2"
                        >
                          View & Offer
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {isOwnTrip && matchingRequests.length === 0 && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  Matching Delivery Requests
                </h2>
                <p className="text-sm text-gray-600">
                  No delivery requests match your trip route yet. Check back later!
                </p>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Traveler Info */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Traveler
              </h3>
              <div className="flex items-center mb-4">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-2xl font-semibold">
                  {trip.traveler.fullName.charAt(0)}
                </div>
                <div className="ml-4">
                  <div className="font-medium text-gray-900">
                    {trip.traveler.fullName}
                  </div>
                  <div className="text-sm text-gray-500">
                    ⭐ {trip.traveler.rating.toFixed(1)} ({trip.traveler.totalReviews}{' '}
                    reviews)
                  </div>
                </div>
              </div>

              {!isOwnTrip && trip.status === 'ACTIVE' && (
                <Button
                  className="w-full"
                  onClick={() => {
                    // Navigate to request creation with this trip pre-selected
                    router.push(`/requests/new?tripId=${trip.id}`);
                  }}
                >
                  Request Delivery
                </Button>
              )}

              {isOwnTrip && (
                <div className="text-sm text-gray-500 text-center">
                  This is your trip
                </div>
              )}
            </Card>

            {/* Pricing Breakdown */}
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Pricing Example
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">1 kg item</span>
                  <span className="font-medium">{formatCurrency(trip.pricePerKg)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">5 kg item</span>
                  <span className="font-medium">
                    {formatCurrency(trip.pricePerKg * 5)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">10 kg item</span>
                  <span className="font-medium">
                    {formatCurrency(trip.pricePerKg * 10)}
                  </span>
                </div>
                <div className="pt-3 border-t border-gray-200 text-xs text-gray-500">
                  Platform fee (15%) and payment processing fees apply
                </div>
              </div>
            </Card>
          </div>
        </div>
        </div>
      </div>
    </AuthLayout>
  );
}
