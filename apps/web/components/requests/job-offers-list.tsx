'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Eye, User, Calendar, DollarSign } from 'lucide-react';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface JobOffer {
  id: string;
  status: string;
  agreedPrice: number;
  platformFee: number;
  travelerPayout: number;
  currency: string;
  createdAt: string;
  trip: {
    id: string;
    originCity: string;
    destCity: string;
    departureDate: string;
  };
  traveler: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl?: string;
    rating: number;
    totalReviews: number;
  };
}

interface JobOffersListProps {
  requestId: string;
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  PAID: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  COMPLETED: 'bg-green-100 text-green-800',
};

export function JobOffersList({ requestId }: JobOffersListProps) {
  const router = useRouter();
  const token = useAuthStore((state) => state.accessToken);
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetchOffers();
  }, [requestId, token]);

  const fetchOffers = async () => {
    try {
      const response = await axios.get(`${API_URL}/requests/${requestId}/jobs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOffers(response.data);
    } catch (error) {
      console.error('Failed to fetch job offers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (jobId: string) => {
    if (!confirm('Are you sure you want to accept this offer? All other pending offers will be automatically rejected.')) {
      return;
    }

    setActionLoading(jobId);
    try {
      await axios.post(
        `${API_URL}/jobs/${jobId}/accept`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchOffers();
      alert('Job offer accepted! You can now proceed to payment.');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to accept offer');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (jobId: string) => {
    const reason = prompt('Optional: Provide a reason for rejection');

    setActionLoading(jobId);
    try {
      await axios.post(
        `${API_URL}/jobs/${jobId}/reject`,
        { reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchOffers();
      alert('Job offer rejected.');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to reject offer');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center text-gray-500">Loading offers...</div>
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Job Offers (0)</h2>
        <p className="text-gray-500 text-center py-8">
          No job offers yet. Travelers will create offers when they're interested in delivering your item.
        </p>
      </div>
    );
  }

  const pendingCount = offers.filter(o => o.status === 'PENDING').length;
  const acceptedOffer = offers.find(o => o.status === 'ACCEPTED' || o.status === 'PAID');

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          Job Offers ({offers.length})
        </h2>
        {pendingCount > 0 && (
          <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
            {pendingCount} Pending
          </span>
        )}
      </div>

      <div className="space-y-4">
        {offers.map((offer) => (
          <div
            key={offer.id}
            className={`border rounded-lg p-4 ${
              offer.status === 'ACCEPTED' || offer.status === 'PAID'
                ? 'border-green-300 bg-green-50'
                : 'border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold">
                  {offer.traveler.fullName.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{offer.traveler.fullName}</h3>
                  <p className="text-sm text-gray-500">
                    ⭐ {offer.traveler.rating.toFixed(1)} ({offer.traveler.totalReviews} reviews)
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[offer.status]}`}>
                {offer.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
              <div>
                <span className="text-gray-500 flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Departure:
                </span>
                <p className="text-gray-900">
                  {new Date(offer.trip.departureDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <span className="text-gray-500 flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  Offered Price:
                </span>
                <p className="text-gray-900 font-semibold">
                  {offer.currency} {offer.agreedPrice.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="text-xs text-gray-500 mb-3">
              Created {formatDistanceToNow(new Date(offer.createdAt), { addSuffix: true })}
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => router.push(`/jobs/${offer.id}`)}
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
              >
                <Eye className="w-4 h-4" />
                View Details
              </Button>

              {offer.status === 'PENDING' && (
                <>
                  <Button
                    onClick={() => handleAccept(offer.id)}
                    disabled={actionLoading === offer.id || !!acceptedOffer}
                    size="sm"
                    className="flex items-center gap-1 bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Accept
                  </Button>
                  <Button
                    onClick={() => handleReject(offer.id)}
                    disabled={actionLoading === offer.id}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {acceptedOffer && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Next Step:</strong> {acceptedOffer.status === 'ACCEPTED' ? 'Pay for the delivery to proceed' : 'Payment received. The traveler will pick up your item soon.'}
          </p>
        </div>
      )}
    </div>
  );
}
