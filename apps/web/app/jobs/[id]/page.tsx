'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { JobChat } from '@/components/chat/job-chat';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Package, MapPin, DollarSign, Calendar, User } from 'lucide-react';
import axios from 'axios';
import { formatDistanceToNow } from 'date-fns';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

interface Job {
  id: string;
  status: string;
  agreedPrice: number;
  platformFee: number;
  travelerPayout: number;
  currency: string;
  pickupPhoto?: string;
  deliveryPhoto?: string;
  createdAt: string;
  trip: {
    fromCity: string;
    toCity: string;
    departureDate: string;
  };
  request: {
    itemDescription: string;
    itemWeight: number;
    itemValue: number;
    pickupAddress: string;
    deliveryAddress: string;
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
  PAID: 'bg-green-100 text-green-800',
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
  PAID: 'Paid - Ready for Pickup',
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
  const token = useAuthStore((state) => state.accessToken);
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    fetchJob();
  }, [jobId, token]);

  const fetchJob = async () => {
    try {
      const response = await axios.get(`${API_URL}/jobs/${jobId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setJob(response.data);
    } catch (error) {
      console.error('Failed to fetch job:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: string, data?: { photo?: string; reason?: string }) => {
    setActionLoading(true);
    try {
      await axios.post(
        `${API_URL}/jobs/${jobId}/${action}`,
        data || {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchJob();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!job || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Job not found</div>
      </div>
    );
  }

  const isTraveler = job.traveler.id === user.id;
  const isSender = job.sender.id === user.id;
  const counterparty = isTraveler ? job.sender : job.traveler;

  return (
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
            <span className={`px-4 py-2 rounded-full text-sm font-semibold ${STATUS_COLORS[job.status]}`}>
              {STATUS_LABELS[job.status]}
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
                  <p className="text-gray-900 mt-1">{job.request.itemDescription}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Weight:</span>
                    <p className="text-gray-900">{job.request.itemWeight} kg</p>
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-500">Value:</span>
                    <p className="text-gray-900">{job.currency} {job.request.itemValue}</p>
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
                  <p className="text-gray-900">{job.request.pickupAddress}</p>
                  <p className="text-sm text-gray-500">{job.trip.fromCity}</p>
                </div>
                <div className="border-l-2 border-primary-300 pl-4 ml-2">
                  <span className="text-sm font-medium text-gray-500">Delivery:</span>
                  <p className="text-gray-900">{job.request.deliveryAddress}</p>
                  <p className="text-sm text-gray-500">{job.trip.toCity}</p>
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
                  {isTraveler && job.status === 'PAID' && (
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
  );
}
