'use client';

import { useEffect, useState } from 'react';
import { jobOffersApi } from '@/lib/api-job-offers';
import { JobOfferStatus } from '@carryspace/shared';
import { Card } from '@/components/ui/card';

interface JobOffer {
  id: string;
  status: JobOfferStatus;
  proposedPrice: number;
  currency: string;
  message?: string;
  createdAt: string;
  expiresAt: string;
  initiator: {
    id: string;
    fullName: string;
    avatarUrl?: string;
    rating: number;
  };
  recipient: {
    id: string;
    fullName: string;
  };
  trip: {
    originCity: string;
    destCity: string;
    departureDate: string;
  };
  request: {
    itemTitle: string;
    neededBy: string;
  };
}

interface JobOffersListProps {
  requestId?: string;
  tripId?: string;
  type: 'received' | 'sent';
  onOfferAccepted?: (jobId: string) => void;
}

export function JobOffersList({
  requestId,
  tripId,
  type,
  onOfferAccepted,
}: JobOffersListProps) {
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadOffers();
  }, [type, requestId, tripId]);

  const loadOffers = async () => {
    try {
      setLoading(true);
      setError(null);

      let offers;
      if (type === 'received') {
        offers = await jobOffersApi.getReceived();
      } else {
        offers = await jobOffersApi.getSent();
      }

      // Filter by requestId or tripId if provided
      let filtered = (Array.isArray(offers) ? offers : offers?.data || []);
      if (requestId) {
        filtered = filtered.filter((o: JobOffer) => o.request?.id === requestId);
      }
      if (tripId) {
        filtered = filtered.filter((o: JobOffer) => o.trip?.id === tripId);
      }

      setOffers(filtered);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (offerId: string) => {
    try {
      const job = await jobOffersApi.accept(offerId);
      if (job && job.id) {
        setOffers((prev) => prev.filter((o) => o.id !== offerId));
        onOfferAccepted?.(job.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept offer');
    }
  };

  const handleReject = async (offerId: string) => {
    try {
      await jobOffersApi.reject(offerId);
      setOffers((prev) => prev.filter((o) => o.id !== offerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject offer');
    }
  };

  const handleWithdraw = async (offerId: string) => {
    try {
      await jobOffersApi.withdraw(offerId);
      setOffers((prev) => prev.filter((o) => o.id !== offerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to withdraw offer');
    }
  };

  if (loading) {
    return <div className="p-4 text-center">Loading offers...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-600">{error}</div>;
  }

  if (offers.length === 0) {
    return <div className="p-4 text-gray-500">No offers</div>;
  }

  return (
    <div className="space-y-4">
      {offers.map((offer) => (
        <Card key={offer.id} className="p-4">
          <div className="flex justify-between items-start mb-3">
            <div className="flex items-start gap-3 flex-1">
              {offer.initiator.avatarUrl && (
                <img
                  src={offer.initiator.avatarUrl}
                  alt={offer.initiator.fullName}
                  className="w-10 h-10 rounded-full"
                />
              )}
              <div>
                <h3 className="font-semibold">{offer.initiator.fullName}</h3>
                <p className="text-sm text-gray-600">
                  Rating: {offer.initiator.rating} ⭐
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold">
                {offer.proposedPrice} {offer.currency}
              </p>
              <span
                className={`text-xs px-2 py-1 rounded-full ${
                  offer.status === JobOfferStatus.PENDING
                    ? 'bg-yellow-100 text-yellow-800'
                    : offer.status === JobOfferStatus.ACCEPTED
                    ? 'bg-green-100 text-green-800'
                    : offer.status === JobOfferStatus.REJECTED
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                {offer.status}
              </span>
            </div>
          </div>

          <div className="text-sm text-gray-600 mb-3">
            <p>
              Route: {offer.trip.originCity} → {offer.trip.destCity}
            </p>
            <p>Item: {offer.request.itemTitle}</p>
            <p>Departure: {new Date(offer.trip.departureDate).toLocaleDateString()}</p>
          </div>

          {offer.message && (
            <div className="bg-gray-50 p-2 rounded text-sm mb-3">
              <p className="font-semibold text-gray-700">Message:</p>
              <p>{offer.message}</p>
            </div>
          )}

          {type === 'received' && offer.status === JobOfferStatus.PENDING && (
            <div className="flex gap-2 pt-3 border-t">
              <button
                onClick={() => handleAccept(offer.id)}
                className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700"
              >
                Accept
              </button>
              <button
                onClick={() => handleReject(offer.id)}
                className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700"
              >
                Reject
              </button>
            </div>
          )}

          {type === 'sent' && offer.status === JobOfferStatus.PENDING && (
            <div className="pt-3 border-t">
              <button
                onClick={() => handleWithdraw(offer.id)}
                className="w-full bg-gray-600 text-white py-2 rounded hover:bg-gray-700"
              >
                Withdraw
              </button>
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
