'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { AuthLayout } from '@/components/auth-layout';
import { unwrapApiData } from '@/lib/api-response';

interface Job {
  id: string;
  tripId: string;
  requestId: string;
  travelerId: string;
  senderId: string;
  trip: {
    originCity: string;
    destCity: string;
  };
  request: {
    itemCategory: string;
    itemDescription: string;
    weightKg: number;
  };
  traveler: {
    fullName: string;
  };
  sender: {
    fullName: string;
  };
  status: string;
  totalPrice: number;
  platformFee: number;
  travelerPayout: number;
  createdAt: string;
}

export default function JobsPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);

  const { data: jobs = [], isLoading } = useQuery<Job[]>({
    queryKey: ['jobs'],
    queryFn: async () => {
      const response = await api.get('/jobs/me');
      return unwrapApiData<Job[]>(response.data);
    },
    enabled: !!user,
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'ACCEPTED':
        return 'bg-blue-100 text-blue-800';
      case 'PAYMENT_HELD':
        return 'bg-purple-100 text-purple-800';
      case 'PICKED_UP':
        return 'bg-indigo-100 text-indigo-800';
      case 'IN_TRANSIT':
        return 'bg-cyan-100 text-cyan-800';
      case 'DELIVERED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'DISPUTED':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Jobs</h1>
          <p className="mt-2 text-gray-600">
            Track your active and completed deliveries
          </p>
        </div>

        {/* Jobs List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : jobs.length > 0 ? (
          <div className="space-y-4">
            {jobs.map((job) => {
              const isTraveler = user?.id === job.travelerId;
              const counterparty = isTraveler ? job.sender : job.traveler;
              const role = isTraveler ? 'Traveler' : 'Sender';

              return (
                <Card
                  key={job.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => router.push(`/jobs/${job.id}`)}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between">
                      {/* Left Side - Job Info */}
                      <div className="flex-1">
                        {/* Route */}
                        <div className="flex items-center mb-3">
                          <div className="text-lg font-semibold text-gray-900">
                            {job.trip.originCity} → {job.trip.destCity}
                          </div>
                          <span className="ml-3 text-sm text-gray-500">
                            ({role})
                          </span>
                        </div>

                        {/* Item Details */}
                        <div className="mb-3">
                          <div className="text-sm font-medium text-gray-500">Item</div>
                          <div className="text-gray-900">
                            {job.request.itemCategory} - {job.request.weightKg}kg
                          </div>
                          <div className="text-sm text-gray-600 line-clamp-1">
                            {job.request.itemDescription}
                          </div>
                        </div>

                        {/* Counterparty */}
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 text-sm font-semibold">
                            {counterparty.fullName.charAt(0)}
                          </div>
                          <div className="ml-2">
                            <div className="text-sm text-gray-900">
                              {isTraveler ? 'Sender' : 'Traveler'}: {counterparty.fullName}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Side - Status & Price */}
                      <div className="ml-6 text-right">
                        {/* Status */}
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            job.status
                          )}`}
                        >
                          {job.status.replace(/_/g, ' ')}
                        </span>

                        {/* Price */}
                        <div className="mt-3">
                          <div className="text-sm text-gray-500">
                            {isTraveler ? 'You earn' : 'Total'}
                          </div>
                          <div className="text-xl font-bold text-gray-900">
                            {formatCurrency(
                              isTraveler ? job.travelerPayout : job.totalPrice
                            )}
                          </div>
                        </div>

                        {/* Date */}
                        <div className="mt-2 text-xs text-gray-500">
                          {formatDate(job.createdAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <div className="text-gray-500 mb-4">
              <div className="text-6xl mb-4">📦</div>
              <p className="text-lg">No jobs yet</p>
              <p className="text-sm mt-2">
                {user ? 'Start by browsing trips or posting a delivery request' : ''}
              </p>
            </div>
            <div className="flex gap-4 justify-center mt-6">
              <Button
                onClick={() => router.push('/trips')}
                className="bg-primary-600 hover:bg-primary-700 text-white"
              >
                Browse Trips
              </Button>
              <Button
                onClick={() => router.push('/requests')}
                variant="outline"
              >
                Browse Requests
              </Button>
            </div>
          </Card>
        )}
        </div>
      </div>
    </AuthLayout>
  );
}
