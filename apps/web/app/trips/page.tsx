'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pagination } from '@/components/ui/pagination';
import { useRouter } from 'next/navigation';
import { formatCurrency, formatDate } from '@/lib/utils';
import { AuthLayout } from '@/components/auth-layout';
import { useDebounce } from '@/hooks/useDebounce';
import { usePagination } from '@/hooks/usePagination';
import { ApiEnvelope, unwrapApiData, unwrapApiPagination } from '@/lib/api-response';
import { Search, MapPin, ArrowUpDown, SlidersHorizontal, Plus, X, Plane } from 'lucide-react';

interface Trip {
  id: string;
  travelerId: string;
  traveler: {
    fullName: string;
    rating: number;
    totalReviews: number;
  };
  originCity: string;
  originCountry: string;
  destCity: string;
  destCountry: string;
  departureDate: string;
  arrivalDate: string;
  capacityKg: number;
  remainingKg: number;
  pricePerKg: number;
  status: string;
}

export default function TripsPage() {
  const router = useRouter();
  const [search, setSearch] = useState({
    originCity: '',
    destCity: '',
    status: 'ACTIVE'
  });
  const [sortBy, setSortBy] = useState<'departureDate' | 'pricePerKg' | 'createdAt' | 'remainingKg'>('departureDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Debounce search inputs
  const debouncedSearch = useDebounce(search, 500);

  // Pagination state
  const pagination = usePagination(10);

  // Fetch trips with pagination
  const { data: response, isLoading } = useQuery<ApiEnvelope<Trip[]>>({
    queryKey: ['trips', debouncedSearch, pagination.page, pagination.limit, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', pagination.page.toString());
      params.append('limit', pagination.limit.toString());

      if (debouncedSearch.originCity) {
        params.append('originCity', debouncedSearch.originCity);
      }
      if (debouncedSearch.destCity) {
        params.append('destCity', debouncedSearch.destCity);
      }
      if (debouncedSearch.status) {
        params.append('status', debouncedSearch.status);
      }
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);

      const res = await api.get(`/trips?${params.toString()}`);
      return res.data;
    },
  });

  // Update total when data changes
  useEffect(() => {
    const paginationMetadata = unwrapApiPagination(response);
    if (paginationMetadata) {
      pagination.setTotal(paginationMetadata.total);
    }
  }, [response]);

  // Reset to page 1 when filters change
  useEffect(() => {
    pagination.reset();
  }, [debouncedSearch, sortBy, sortOrder]);

  const trips = response ? unwrapApiData<Trip[]>(response) : [];
  const totalItems = unwrapApiPagination(response)?.total || 0;

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Browse Trips</h1>
          <p className="mt-2 text-gray-600">
            Find travelers going to your destination
          </p>
        </div>

        {/* Search Filters */}
        <Card className="p-6 mb-8 shadow-lg">
          {/* Header with CTA */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-slate-700">
              <SlidersHorizontal className="w-5 h-5" />
              <h2 className="text-lg font-semibold">Search & Filter</h2>
            </div>
            <Button
              onClick={() => router.push('/trips/new')}
              className="bg-primary-600 hover:bg-primary-700 text-white shadow-md gap-2"
            >
              <Plus className="w-4 h-4" />
              Post Trip
            </Button>
          </div>

          {/* Search Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Origin City */}
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1 text-primary-500" />
                Origin City
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Where are you traveling from?"
                  value={search.originCity}
                  onChange={(e) => setSearch({ ...search, originCity: e.target.value })}
                  className="w-full pl-10 pr-10 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all bg-white shadow-sm hover:border-primary-300"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                {search.originCity && (
                  <button
                    onClick={() => setSearch({ ...search, originCity: '' })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Destination City */}
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Plane className="w-4 h-4 inline mr-1 text-primary-500" />
                Destination City
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Where are you going?"
                  value={search.destCity}
                  onChange={(e) => setSearch({ ...search, destCity: e.target.value })}
                  className="w-full pl-10 pr-10 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all bg-white shadow-sm hover:border-primary-300"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                {search.destCity && (
                  <button
                    onClick={() => setSearch({ ...search, destCity: '' })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filters & Sorting Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 border-b border-slate-200">
            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Status
              </label>
              <select
                value={search.status}
                onChange={(e) => setSearch({ ...search, status: e.target.value })}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all bg-white shadow-sm hover:border-primary-300 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">🟢 Active</option>
                <option value="FULL">🟡 Full</option>
                <option value="DEPARTED">✈️ Departed</option>
                <option value="COMPLETED">✅ Completed</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <ArrowUpDown className="w-4 h-4 inline mr-1 text-primary-500" />
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all bg-white shadow-sm hover:border-primary-300 cursor-pointer"
              >
                <option value="departureDate">📅 Departure Date</option>
                <option value="pricePerKg">💰 Price</option>
                <option value="remainingKg">📦 Capacity</option>
                <option value="createdAt">🆕 Recently Posted</option>
              </select>
            </div>

            {/* Sort Order */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Order
              </label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as any)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all bg-white shadow-sm hover:border-primary-300 cursor-pointer"
              >
                <option value="asc">↑ Ascending</option>
                <option value="desc">↓ Descending</option>
              </select>
            </div>
          </div>

          {/* Active Filters Pills */}
          {(debouncedSearch.originCity || debouncedSearch.destCity) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-600">Active filters:</span>
              {debouncedSearch.originCity && (
                <button
                  onClick={() => setSearch({ ...search, originCity: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 hover:bg-primary-200 transition-colors"
                >
                  <MapPin className="w-3 h-3" />
                  From: {debouncedSearch.originCity}
                  <X className="w-3 h-3" />
                </button>
              )}
              {debouncedSearch.destCity && (
                <button
                  onClick={() => setSearch({ ...search, destCity: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 hover:bg-primary-200 transition-colors"
                >
                  <Plane className="w-3 h-3" />
                  To: {debouncedSearch.destCity}
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={() => setSearch({ originCity: '', destCity: '', status: 'ACTIVE' })}
                className="text-xs text-primary-600 hover:text-primary-800 font-medium underline ml-2"
              >
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* Trips Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <p className="mt-2 text-gray-600">Loading trips...</p>
          </div>
        ) : trips.length > 0 ? (
          <>
            <div className="mb-4 text-sm text-gray-600">
              Found {totalItems} trip{totalItems !== 1 ? 's' : ''}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trips.map((trip: Trip) => (
                <Card
                  key={trip.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => router.push(`/trips/${trip.id}`)}
                >
                  <div className="p-6">
                    {/* Route */}
                    <div className="mb-4">
                      <div className="flex items-center text-lg font-semibold text-gray-900">
                        <span>{trip.originCity}</span>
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
                        <span>{trip.destCity}</span>
                      </div>
                    </div>

                    {/* Dates */}
                    <div className="mb-4 text-sm text-gray-600">
                      <div>Departure: {formatDate(trip.departureDate)}</div>
                      <div>Arrival: {formatDate(trip.arrivalDate)}</div>
                    </div>

                    {/* Traveler Info */}
                    <div className="mb-4 flex items-center">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-semibold">
                        {trip.traveler.fullName.charAt(0)}
                      </div>
                      <div className="ml-3">
                        <div className="text-sm font-medium text-gray-900">
                          {trip.traveler.fullName}
                        </div>
                        <div className="text-sm text-gray-500">
                          ⭐ {trip.traveler.rating.toFixed(1)} ({trip.traveler.totalReviews} reviews)
                        </div>
                      </div>
                    </div>

                    {/* Capacity & Price */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                      <div className="text-sm text-gray-600">
                        {trip.remainingKg}kg available
                      </div>
                      <div className="text-lg font-bold text-blue-600">
                        {formatCurrency(trip.pricePerKg)}/kg
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="mt-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          trip.status === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : trip.status === 'FULL'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {trip.status}
                      </span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Pagination */}
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={pagination.setPage}
              pageSize={pagination.limit}
              onPageSizeChange={pagination.setLimit}
              totalItems={totalItems}
            />
          </>
        ) : (
          <Card className="p-12 text-center">
            <div className="text-gray-400 mb-4">
              <svg
                className="mx-auto h-12 w-12"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-gray-500">No trips found. Try adjusting your search filters.</p>
            <Button
              onClick={() => setSearch({ originCity: '', destCity: '', status: '' })}
              variant="outline"
              className="mt-4"
            >
              Clear Filters
            </Button>
          </Card>
        )}
        </div>
      </div>
    </AuthLayout>
  );
}
