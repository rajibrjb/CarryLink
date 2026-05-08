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
import { Search, MapPin, ArrowUpDown, SlidersHorizontal, Plus, X, Package } from 'lucide-react';

interface Request {
  id: string;
  senderId: string;
  sender: {
    fullName: string;
    rating: number;
    totalReviews: number;
  };
  pickupCity: string;
  pickupCountry: string;
  dropoffCity: string;
  dropoffCountry: string;
  neededBy: string;
  itemCategory: string;
  itemDescription: string;
  itemTitle: string;
  weightKg: number;
  budget: number;
  currency: string;
  status: string;
}

export default function RequestsPage() {
  const router = useRouter();
  const [search, setSearch] = useState({
    pickupCity: '',
    dropoffCity: '',
    status: 'OPEN'
  });
  const [sortBy, setSortBy] = useState<'neededBy' | 'budget' | 'createdAt' | 'weightKg'>('neededBy');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Debounce search inputs
  const debouncedSearch = useDebounce(search, 500);

  // Pagination state
  const pagination = usePagination(10);

  // Fetch requests with pagination
  const { data: response, isLoading } = useQuery<ApiEnvelope<Request[]>>({
    queryKey: ['requests', debouncedSearch, pagination.page, pagination.limit, sortBy, sortOrder],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', pagination.page.toString());
      params.append('limit', pagination.limit.toString());

      if (debouncedSearch.pickupCity) {
        params.append('pickupCity', debouncedSearch.pickupCity);
      }
      if (debouncedSearch.dropoffCity) {
        params.append('dropoffCity', debouncedSearch.dropoffCity);
      }
      if (debouncedSearch.status) {
        params.append('status', debouncedSearch.status);
      }
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);

      const res = await api.get(`/requests?${params.toString()}`);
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

  const requests = response ? unwrapApiData<Request[]>(response) : [];
  const totalItems = unwrapApiPagination(response)?.total || 0;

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
        <Card className="p-6 mb-8 shadow-lg">
          {/* Header with CTA */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-slate-700">
              <SlidersHorizontal className="w-5 h-5" />
              <h2 className="text-lg font-semibold">Search & Filter</h2>
            </div>
            <Button
              onClick={() => router.push('/requests/new')}
              className="bg-purple-600 hover:bg-purple-700 text-white shadow-md gap-2"
            >
              <Plus className="w-4 h-4" />
              Post Request
            </Button>
          </div>

          {/* Search Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Pickup City */}
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1 text-purple-500" />
                Pickup City
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Where should it be picked up?"
                  value={search.pickupCity}
                  onChange={(e) => setSearch({ ...search, pickupCity: e.target.value })}
                  className="w-full pl-10 pr-10 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white shadow-sm hover:border-purple-300"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                {search.pickupCity && (
                  <button
                    onClick={() => setSearch({ ...search, pickupCity: '' })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Dropoff City */}
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <Package className="w-4 h-4 inline mr-1 text-purple-500" />
                Dropoff City
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Where should it be delivered?"
                  value={search.dropoffCity}
                  onChange={(e) => setSearch({ ...search, dropoffCity: e.target.value })}
                  className="w-full pl-10 pr-10 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white shadow-sm hover:border-purple-300"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                {search.dropoffCity && (
                  <button
                    onClick={() => setSearch({ ...search, dropoffCity: '' })}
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
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white shadow-sm hover:border-purple-300 cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="OPEN">🟢 Open</option>
                <option value="MATCHED">🔵 Matched</option>
                <option value="PAID">💳 Paid</option>
                <option value="IN_TRANSIT">🚚 In Transit</option>
                <option value="DELIVERED">📦 Delivered</option>
                <option value="COMPLETED">✅ Completed</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                <ArrowUpDown className="w-4 h-4 inline mr-1 text-purple-500" />
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white shadow-sm hover:border-purple-300 cursor-pointer"
              >
                <option value="neededBy">⏰ Needed By Date</option>
                <option value="budget">💰 Budget</option>
                <option value="weightKg">⚖️ Weight</option>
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
                className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white shadow-sm hover:border-purple-300 cursor-pointer"
              >
                <option value="asc">↑ Ascending</option>
                <option value="desc">↓ Descending</option>
              </select>
            </div>
          </div>

          {/* Active Filters Pills */}
          {(debouncedSearch.pickupCity || debouncedSearch.dropoffCity) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-600">Active filters:</span>
              {debouncedSearch.pickupCity && (
                <button
                  onClick={() => setSearch({ ...search, pickupCity: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 hover:bg-purple-200 transition-colors"
                >
                  <MapPin className="w-3 h-3" />
                  Pickup: {debouncedSearch.pickupCity}
                  <X className="w-3 h-3" />
                </button>
              )}
              {debouncedSearch.dropoffCity && (
                <button
                  onClick={() => setSearch({ ...search, dropoffCity: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 hover:bg-purple-200 transition-colors"
                >
                  <Package className="w-3 h-3" />
                  Dropoff: {debouncedSearch.dropoffCity}
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={() => setSearch({ pickupCity: '', dropoffCity: '', status: 'OPEN' })}
                className="text-xs text-purple-600 hover:text-purple-800 font-medium underline ml-2"
              >
                Clear all filters
              </button>
            </div>
          )}
        </Card>

        {/* Requests Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            <p className="mt-2 text-gray-600">Loading requests...</p>
          </div>
        ) : requests.length > 0 ? (
          <>
            <div className="mb-4 text-sm text-gray-600">
              Found {totalItems} request{totalItems !== 1 ? 's' : ''}
            </div>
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
                        <span>{request.pickupCity}</span>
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
                        <span>{request.dropoffCity}</span>
                      </div>
                    </div>

                    {/* Item Info */}
                    <div className="mb-4">
                      <div className="text-sm font-medium text-gray-500">Item</div>
                      <div className="mt-1 font-medium text-gray-900">{request.itemTitle || request.itemCategory}</div>
                      <div className="mt-1 text-sm text-gray-600 line-clamp-2">
                        {request.itemDescription}
                      </div>
                    </div>

                    {/* Needed By Date */}
                    <div className="mb-4 text-sm text-gray-600">
                      <div>Needed by: {formatDate(request.neededBy)}</div>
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
                        {formatCurrency(request.budget)}
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="mt-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          request.status === 'OPEN'
                            ? 'bg-green-100 text-green-800'
                            : request.status === 'MATCHED'
                            ? 'bg-blue-100 text-blue-800'
                            : request.status === 'IN_TRANSIT'
                            ? 'bg-yellow-100 text-yellow-800'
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
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
            </div>
            <p className="text-gray-500">No requests found. Try adjusting your search filters.</p>
            <Button
              onClick={() => setSearch({ pickupCity: '', dropoffCity: '', status: '' })}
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
