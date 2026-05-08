'use client';

import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter, useParams } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { jobOffersApi } from '@/lib/api-job-offers';

export default function TripDetailPage() {
  const router = useRouter();
  const params = useParams();
  const user = useAuthStore((state) => state.user);
  const tripId = params.id as string;

  // Modal state
  const [showMakeOfferModal, setShowMakeOfferModal] = useState(false);
  const [useExistingRequest, setUseExistingRequest] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [weight, setWeight] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [message, setMessage] = useState('');

  const { data: trip, isLoading } = useQuery({
    queryKey: ['trip', tripId],
    queryFn: async () => {
      const response = await api.get(`/trips/${tripId}`);
      return unwrapApiData(response.data);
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
      return unwrapApiData(response.data);
    },
    enabled: !!trip && user?.id === trip.travelerId,
  });

  // Fetch user's existing requests that match this trip's route
  const { data: myMatchingRequests = [] } = useQuery({
    queryKey: ['my-requests-matching', trip?.originCity, trip?.destCity],
    queryFn: async () => {
      if (!trip || !user) return [];

      const response = await api.get('/requests/my');
      const allMyRequests = unwrapApiData(response.data);

      // Filter requests that:
      // 1. Match the trip route (pickup → dropoff cities)
      // 2. Are still OPEN (not matched/completed)
      // 3. Weight fits in trip capacity
      return allMyRequests.filter((req: any) =>
        req.pickupCity === trip.originCity &&
        req.dropoffCity === trip.destCity &&
        req.status === 'OPEN' &&
        req.weightKg <= trip.remainingKg
      );
    },
    enabled: !!trip && !!user && user.id !== trip?.travelerId,
  });

  // Auto-select mode when modal opens
  useEffect(() => {
    if (showMakeOfferModal && myMatchingRequests.length > 0) {
      setUseExistingRequest(true);
    } else {
      setUseExistingRequest(false);
    }
  }, [showMakeOfferModal, myMatchingRequests.length]);

  // Create request and offer mutation
  const createOfferMutation = useMutation({
    mutationFn: async (data: {
      useExisting: boolean;
      existingRequestId?: string;
      newRequest?: {
        itemTitle: string;
        itemDescription?: string;
        weight: number;
      };
      proposedPrice: number;
      message: string;
    }) => {
      let requestId: string;

      if (data.useExisting && data.existingRequestId) {
        // Mode 1: Use existing request
        requestId = data.existingRequestId;
      } else if (data.newRequest) {
        // Mode 2: Create new request
        const requestPayload = {
          pickupCity: trip.originCity,
          pickupCountry: trip.originCountry,
          dropoffCity: trip.destCity,
          dropoffCountry: trip.destCountry,
          itemTitle: data.newRequest.itemTitle,
          itemDescription: data.newRequest.itemDescription,
          itemCategory: 'General',
          weightKg: data.newRequest.weight,
          budget: data.proposedPrice,
          currency: 'USD',
          neededBy: new Date(trip.departureDate).toISOString(),
        };

        const requestRes = await api.post('/requests', requestPayload);
        const newRequest = unwrapApiData(requestRes.data);
        requestId = newRequest.id;
      } else {
        throw new Error('Must provide either existing request or new request data');
      }

      // Create job offer (same for both modes)
      const offerPayload = {
        tripId: trip.id,
        requestId,
        proposedPrice: data.proposedPrice,
        message: data.message,
      };

      return await jobOffersApi.create(offerPayload);
    },
    onSuccess: () => {
      alert('Offer sent successfully! The traveler will review your request.');
      handleModalClose();
    },
    onError: (error: any) => {
      const message = error.response?.data?.message;
      alert(Array.isArray(message) ? message.join(', ') : message || 'Failed to send offer');
    },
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

  // Reset modal state
  const handleModalClose = () => {
    setShowMakeOfferModal(false);
    setUseExistingRequest(false);
    setSelectedRequestId('');
    setItemTitle('');
    setItemDescription('');
    setWeight('');
    setProposedPrice('');
    setMessage('');
  };

  // Check if submit button should be disabled
  const isSubmitDisabled = () => {
    if (createOfferMutation.isPending) return true;
    if (!proposedPrice || Number(proposedPrice) <= 0) return true;

    if (useExistingRequest) {
      return !selectedRequestId;
    } else {
      return !itemTitle || !weight || Number(weight) <= 0;
    }
  };

  // Handle form submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSubmit();
  };

  // Handle submit button click
  const handleSubmit = () => {
    createOfferMutation.mutate({
      useExisting: useExistingRequest,
      existingRequestId: useExistingRequest ? selectedRequestId : undefined,
      newRequest: !useExistingRequest ? {
        itemTitle,
        itemDescription,
        weight: Number(weight),
      } : undefined,
      proposedPrice: Number(proposedPrice),
      message,
    });
  };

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
                  onClick={() => setShowMakeOfferModal(true)}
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

        {/* Make Offer Modal - Compact Popup */}
        {showMakeOfferModal && (
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-md shadow-2xl">
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Request Delivery</h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Make an offer to {trip.traveler.fullName}
                  </p>
                </div>
                <button
                  onClick={handleModalClose}
                  className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
                  disabled={createOfferMutation.isPending}
                >
                  ✕
                </button>
              </div>

              {/* Mode Toggle (if user has matching requests) */}
              {myMatchingRequests.length > 0 && (
                <div className="px-6 pt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setUseExistingRequest(true)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${
                      useExistingRequest
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Select Existing Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseExistingRequest(false)}
                    className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${
                      !useExistingRequest
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Create New Request
                  </button>
                </div>
              )}

              {/* Modal Content */}
              <form onSubmit={handleFormSubmit} className="px-6 py-5 space-y-4">
                {/* MODE 1: Select Existing Request */}
                {useExistingRequest && myMatchingRequests.length > 0 && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Your Request
                      </label>
                      <select
                        value={selectedRequestId}
                        onChange={(e) => {
                          setSelectedRequestId(e.target.value);
                          // Auto-populate price from selected request budget
                          const selected = myMatchingRequests.find((r: any) => r.id === e.target.value);
                          if (selected?.budget) {
                            setProposedPrice(selected.budget.toString());
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">Choose a request...</option>
                        {myMatchingRequests.map((req: any) => (
                          <option key={req.id} value={req.id}>
                            {req.itemTitle} | {req.weightKg}kg | {formatCurrency(req.budget)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Show selected request details */}
                    {selectedRequestId && (() => {
                      const selected = myMatchingRequests.find((r: any) => r.id === selectedRequestId);
                      return selected ? (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                          <div className="font-semibold text-blue-900 mb-2">Request Details:</div>
                          <div className="space-y-1 text-blue-800">
                            <div><strong>Item:</strong> {selected.itemTitle}</div>
                            {selected.itemDescription && (
                              <div><strong>Description:</strong> {selected.itemDescription}</div>
                            )}
                            <div><strong>Weight:</strong> {selected.weightKg} kg</div>
                            <div><strong>Budget:</strong> {formatCurrency(selected.budget)}</div>
                            <div><strong>Needed By:</strong> {formatDate(selected.neededBy)}</div>
                          </div>
                        </div>
                      ) : null;
                    })()}
                  </>
                )}

                {/* MODE 2: Create New Request */}
                {!useExistingRequest && (
                  <>
                    {/* Item Title */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        What do you need delivered?
                      </label>
                      <input
                        type="text"
                        value={itemTitle}
                        onChange={(e) => setItemTitle(e.target.value)}
                        placeholder="e.g., Documents, Gifts, Electronics"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={createOfferMutation.isPending}
                        required
                      />
                    </div>

                    {/* Item Description */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Item Description <span className="text-gray-500">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={itemDescription}
                        onChange={(e) => setItemDescription(e.target.value)}
                        placeholder="e.g., Blue envelope with documents"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={createOfferMutation.isPending}
                      />
                    </div>

                    {/* Weight */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Weight (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        max={trip.remainingKg}
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder={`Max: ${trip.remainingKg} kg available`}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={createOfferMutation.isPending}
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Available capacity: {trip.remainingKg} kg
                      </p>
                    </div>
                  </>
                )}

                {/* Price Input (shown in both modes) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Price You'll Pay (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={proposedPrice}
                    onChange={(e) => setProposedPrice(e.target.value)}
                    placeholder="Enter your offer price"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={createOfferMutation.isPending}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Trip rate: {formatCurrency(trip.pricePerKg)}/kg
                  </p>
                </div>

                {/* Pricing Breakdown */}
                {proposedPrice && Number(proposedPrice) > 0 && (
                  <div className="bg-gray-50 rounded-lg p-3 text-sm space-y-1 border border-gray-200">
                    <div className="flex justify-between text-gray-700">
                      <span>Your Price:</span>
                      <span className="font-medium">{formatCurrency(Number(proposedPrice))}</span>
                    </div>
                    <div className="flex justify-between text-gray-600">
                      <span className="text-xs">Platform Fee (15%):</span>
                      <span className="text-xs">-{formatCurrency(Number(proposedPrice) * 0.15)}</span>
                    </div>
                    <div className="border-t border-gray-300 pt-1 flex justify-between text-green-700 font-semibold">
                      <span>Traveler Gets:</span>
                      <span>{formatCurrency(Number(proposedPrice) * 0.85)}</span>
                    </div>
                  </div>
                )}

                {/* Message Input (optional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message <span className="text-gray-500">(optional)</span>
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Add any special instructions or notes..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm h-20 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={createOfferMutation.isPending}
                  />
                </div>
              </form>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex gap-2">
                <button
                  type="button"
                  onClick={handleModalClose}
                  disabled={createOfferMutation.isPending}
                  className="flex-1 bg-gray-200 text-gray-700 hover:bg-gray-300 py-2 rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  onClick={handleSubmit}
                  disabled={isSubmitDisabled()}
                  className="flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createOfferMutation.isPending ? 'Sending...' : 'Send Offer'}
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </AuthLayout>
  );
}
