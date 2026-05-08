'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { JobChat } from '@/components/chat/job-chat';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Package, MapPin, DollarSign, User } from 'lucide-react';
import api from '@/lib/api';
import { unwrapApiData } from '@/lib/api-response';

interface Job {
  id: string;
  travelerId: string;
  senderId: string;
  status: string;
  agreedPrice: number;
  platformFee: number;
  travelerPayout: number;
  currency: string;
  pickupPhoto?: string;
  deliveryPhoto?: string;
  createdAt: string;
  trip: {
    originCity: string;
    originCountry: string;
    destCity: string;
    destCountry: string;
    departureDate: string;
  };
  request: {
    itemTitle: string;
    itemDescription?: string | null;
    weightKg: number;
    budget: number;
    pickupAddress?: string | null;
    pickupCity: string;
    pickupCountry: string;
    dropoffAddress?: string | null;
    dropoffCity: string;
    dropoffCountry: string;
  };
  traveler: {
    id: string;
    fullName: string;
    email: string;
    rating: number;
  };
  sender: {
    id: string;
    fullName: string;
    email: string;
    rating: number;
  };
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  PAYMENT_HELD: 'bg-green-100 text-green-800',
  PICKED_UP: 'bg-purple-100 text-purple-800',
  IN_TRANSIT: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-orange-100 text-orange-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  DISPUTED: 'bg-red-100 text-red-800',
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending Acceptance',
  ACCEPTED: 'Accepted - Awaiting Payment',
  PAYMENT_HELD: 'Paid - Ready for Pickup',
  PICKED_UP: 'Item Picked Up',
  IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered - Awaiting Confirmation',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Disputed',
};

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = params.id as string;
  const user = useAuthStore((state) => state.user);
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!jobId) {
      console.error('No job ID provided');
      router.push('/jobs');
      return;
    }
    // No need to check token - interceptor handles auth automatically
    fetchJob();
  }, [jobId]);

  const fetchJob = async () => {
    try {
      const response = await api.get(`/jobs/${jobId}`);
      setJob(unwrapApiData<Job>(response.data));
    } catch (error: any) {
      console.error('Failed to fetch job:', error);
      if (error.response?.status === 404) {
        alert('Job not found. It may have been deleted or you may not have access to it.');
        router.push('/jobs');
      } else if (error.response?.status === 401) {
        alert('Please login to view this job.');
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: string, data?: { photo?: string; reason?: string }) => {
    setActionLoading(true);
    try {
      await api.post(`/jobs/${jobId}/${action}`, data || {});
      await fetchJob();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-gray-500">Loading...</div>
        </div>
      </AuthLayout>
    );
  }

  if (!job || !user) {
    return (
      <AuthLayout>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-gray-500">Job not found</div>
        </div>
      </AuthLayout>
    );
  }

  const isTraveler = job.travelerId === user.id;
  const isSender = job.senderId === user.id;
  const counterparty = isTraveler ? job.sender : job.traveler;

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back
          </button>
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">Job Details</h1>
            <span className={`px-4 py-2 rounded-full text-sm font-semibold ${STATUS_COLORS[job.status] || 'bg-gray-100 text-gray-800'}`}>
              {STATUS_LABELS[job.status] || job.status.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Job Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Item Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <Package className="w-5 h-5 mr-2 text-primary-600" />
                Item Details
              </h2>
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Description:</span>
                  <p className="text-gray-900 mt-1">
                    {job.request.itemTitle}
                    {job.request.itemDescription ? ` - ${job.request.itemDescription}` : ''}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Weight:</span>
                    <p className="text-gray-900">{job.request.weightKg} kg</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Budget:</span>
                    <p className="text-gray-900">{job.currency} {job.request.budget}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Route Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <MapPin className="w-5 h-5 mr-2 text-primary-600" />
                Route
              </h2>
              <div className="space-y-4">
                <div>
                  <span className="text-sm font-medium text-gray-500">Pickup:</span>
                  <p className="text-gray-900">
                    {job.request.pickupAddress || `${job.request.pickupCity}, ${job.request.pickupCountry}`}
                  </p>
                  <p className="text-sm text-gray-500">
                    Trip origin: {job.trip.originCity}, {job.trip.originCountry}
                  </p>
                </div>
                <div className="border-l-2 border-primary-300 pl-4 ml-2">
                  <span className="text-sm font-medium text-gray-500">Delivery:</span>
                  <p className="text-gray-900">
                    {job.request.dropoffAddress || `${job.request.dropoffCity}, ${job.request.dropoffCountry}`}
                  </p>
                  <p className="text-sm text-gray-500">
                    Trip destination: {job.trip.destCity}, {job.trip.destCountry}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Departure Date:</span>
                  <p className="text-gray-900">
                    {new Date(job.trip.departureDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-primary-600" />
                Payment
              </h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Agreed Price:</span>
                  <span className="font-semibold text-gray-900">
                    {job.currency} {job.agreedPrice.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Platform Fee:</span>
                  <span className="text-gray-600">
                    {job.currency} {job.platformFee.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="font-medium text-gray-700">Traveler Payout:</span>
                  <span className="font-semibold text-green-600">
                    {job.currency} {job.travelerPayout.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Counterparty Details */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <User className="w-5 h-5 mr-2 text-primary-600" />
                {isTraveler ? 'Sender' : 'Traveler'}
              </h2>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center text-primary-600 font-semibold text-xl">
                  {counterparty.fullName.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{counterparty.fullName}</p>
                  <p className="text-sm text-gray-500">{counterparty.email}</p>
                  <p className="text-sm text-yellow-600">⭐ {counterparty.rating.toFixed(1)}</p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            {job.status !== 'COMPLETED' && job.status !== 'CANCELLED' && job.status !== 'DISPUTED' && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Actions</h2>
                <div className="flex flex-wrap gap-3">
                  {isSender && job.status === 'PENDING' && (
                    <Button onClick={() => handleAction('accept')} disabled={actionLoading}>
                      Accept Job Offer
                    </Button>
                  )}
                  {isSender && job.status === 'ACCEPTED' && (
                    <Button onClick={() => handleAction('pay')} disabled={actionLoading}>
                      Pay for Delivery
                    </Button>
                  )}
                  {isTraveler && job.status === 'PAYMENT_HELD' && (
                    <Button onClick={() => handleAction('pickup', { photo: 'mock-photo-url' })} disabled={actionLoading}>
                      Mark as Picked Up
                    </Button>
                  )}
                  {isTraveler && job.status === 'PICKED_UP' && (
                    <Button onClick={() => handleAction('transit')} disabled={actionLoading}>
                      Mark as In Transit
                    </Button>
                  )}
                  {isTraveler && job.status === 'IN_TRANSIT' && (
                    <Button onClick={() => handleAction('deliver', { photo: 'mock-photo-url' })} disabled={actionLoading}>
                      Mark as Delivered
                    </Button>
                  )}
                  {isSender && job.status === 'DELIVERED' && (
                    <Button onClick={() => handleAction('complete')} disabled={actionLoading}>
                      Confirm Receipt
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Chat */}
          <div className="lg:col-span-1">
            <div className="sticky top-6">
              <div className="h-[600px]">
                <JobChat jobId={jobId} />
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
    </AuthLayout>
  );
}
