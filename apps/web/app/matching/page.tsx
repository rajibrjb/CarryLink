'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { formatCurrency } from '@/lib/utils';
import { AuthLayout } from '@/components/auth-layout';
import { usePagination } from '@/hooks/usePagination';
import { Pagination } from '@/components/ui/pagination';
import { ApiEnvelope, unwrapApiData } from '@/lib/api-response';
import { BarChart3, TrendingUp } from 'lucide-react';

interface RecommendedMatch {
  id: string;
  title: string;
  description: string;
  score: number;
  avatar?: string;
  userName: string;
  location: string;
  price?: number;
}

type SortOption = 'score' | 'name' | 'price';

export default function MatchingPage() {
  const router = useRouter();
  const [sortBy, setSortBy] = useState<SortOption>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [minScore, setMinScore] = useState(0);

  const pagination = usePagination(12);

  // Fetch matching recommendations
  const { data: response, isLoading, error } = useQuery<ApiEnvelope<RecommendedMatch[]>>({
    queryKey: ['recommendations'],
    queryFn: async () => {
      const res = await api.get('/matching/recommendations?limit=100');
      return res.data;
    },
  });

  const matches = response ? unwrapApiData<RecommendedMatch[]>(response) : [];

  // Apply filters and sorting
  const filteredAndSortedMatches = useMemo(() => {
    let filtered = matches.filter(match => match.score >= minScore);

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0;

      if (sortBy === 'score') {
        comparison = b.score - a.score;
      } else if (sortBy === 'name') {
        comparison = a.userName.localeCompare(b.userName);
      } else if (sortBy === 'price') {
        comparison = (a.price || 0) - (b.price || 0);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return sorted;
  }, [matches, sortBy, sortOrder, minScore]);

  // Paginate
  const paginatedMatches = useMemo(() => {
    const start = (pagination.page - 1) * pagination.limit;
    const end = start + pagination.limit;
    return filteredAndSortedMatches.slice(start, end);
  }, [filteredAndSortedMatches, pagination.page, pagination.limit]);

  // Update pagination total
  useMemo(() => {
    pagination.setTotal(filteredAndSortedMatches.length);
  }, [filteredAndSortedMatches.length]);

  const avgScore = matches.length > 0
    ? Math.round(matches.reduce((sum, m) => sum + m.score, 0) / matches.length)
    : 0;

  const highScoreMatches = matches.filter(m => m.score >= 80).length;
  const totalMatches = matches.length;

  return (
    <AuthLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Smart Matching</h1>
            <p className="mt-2 text-gray-600">
              Discover perfectly matched trips and requests based on our intelligent algorithm
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600">Total Matches</p>
                  <p className="text-3xl font-bold text-blue-900 mt-1">{totalMatches}</p>
                </div>
                <BarChart3 className="w-12 h-12 text-blue-300" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600">High Quality Matches</p>
                  <p className="text-3xl font-bold text-green-900 mt-1">{highScoreMatches}</p>
                  <p className="text-xs text-green-700 mt-1">Score 80+</p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-300" />
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600">Average Score</p>
                  <p className="text-3xl font-bold text-purple-900 mt-1">{avgScore}%</p>
                </div>
                <div className="w-12 h-12 bg-purple-300 rounded-full flex items-center justify-center">
                  <span className="text-lg font-bold text-purple-900">⭐</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Filters & Controls */}
          <Card className="p-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Score
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={minScore}
                    onChange={(e) => {
                      setMinScore(Number(e.target.value));
                      pagination.reset();
                    }}
                    className="flex-1"
                  />
                  <span className="text-sm font-semibold text-gray-700 w-10 text-right">
                    {minScore}%
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sort By
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value as SortOption);
                    pagination.reset();
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="score">Match Score</option>
                  <option value="name">Traveler Name</option>
                  <option value="price">Price</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Order
                </label>
                <select
                  value={sortOrder}
                  onChange={(e) => {
                    setSortOrder(e.target.value as 'asc' | 'desc');
                    pagination.reset();
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="desc">Highest First</option>
                  <option value="asc">Lowest First</option>
                </select>
              </div>

              <div className="flex items-end">
                <Button
                  onClick={() => {
                    setMinScore(0);
                    setSortBy('score');
                    setSortOrder('desc');
                    pagination.reset();
                  }}
                  variant="outline"
                  className="w-full"
                >
                  Reset Filters
                </Button>
              </div>
            </div>

            {/* Active Filter Indicator */}
            {minScore > 0 && (
              <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                <span>Active filter:</span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  Score ≥ {minScore}%
                </span>
              </div>
            )}
          </Card>

          {/* Matches Grid */}
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="mt-2 text-gray-600">Finding perfect matches...</p>
            </div>
          ) : error ? (
            <Card className="p-12 text-center border-red-200 bg-red-50">
              <div className="text-red-400 mb-4">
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
                    d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-red-600 font-medium">Failed to load matches</p>
              <p className="text-red-500 text-sm mt-1">Please try again later</p>
              <Button
                onClick={() => router.refresh()}
                variant="outline"
                className="mt-4"
              >
                Retry
              </Button>
            </Card>
          ) : paginatedMatches.length > 0 ? (
            <>
              <div className="mb-4 text-sm text-gray-600">
                Showing {(pagination.page - 1) * pagination.limit + 1} to{' '}
                {Math.min(pagination.page * pagination.limit, filteredAndSortedMatches.length)} of{' '}
                {filteredAndSortedMatches.length} match{filteredAndSortedMatches.length !== 1 ? 'es' : ''}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedMatches.map((match: RecommendedMatch) => {
                  const scoreColor = match.score >= 80 ? 'green' : match.score >= 60 ? 'blue' : 'yellow';
                  const scoreTextColor =
                    scoreColor === 'green' ? 'text-green-700' : scoreColor === 'blue' ? 'text-blue-700' : 'text-yellow-700';
                  const scoreBgColor =
                    scoreColor === 'green' ? 'bg-green-100' : scoreColor === 'blue' ? 'bg-blue-100' : 'bg-yellow-100';

                  return (
                    <Card
                      key={match.id}
                      className="hover:shadow-lg transition-shadow cursor-pointer overflow-hidden"
                      onClick={() => router.push(`/trips/${match.id}`)}
                    >
                      <div className="p-6">
                        {/* Match Score Header */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                              {match.title}
                            </h3>
                          </div>
                          <div className={`ml-4 px-3 py-1 rounded-full text-sm font-bold ${scoreBgColor} ${scoreTextColor}`}>
                            {match.score}%
                          </div>
                        </div>

                        {/* Description */}
                        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                          {match.description}
                        </p>

                        {/* Location */}
                        <div className="flex items-center text-sm text-gray-700 mb-4">
                          <svg
                            className="w-4 h-4 mr-2 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          <span className="font-medium">{match.location}</span>
                        </div>

                        {/* User Info */}
                        <div className="flex items-center mb-4 pb-4 border-b border-gray-200">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                            {match.userName.charAt(0).toUpperCase()}
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900">
                              {match.userName}
                            </div>
                            <div className="text-xs text-gray-500">
                              {scoreColor === 'green' ? 'Excellent match' : scoreColor === 'blue' ? 'Good match' : 'Fair match'}
                            </div>
                          </div>
                        </div>

                        {/* Price & Action */}
                        <div className="flex items-center justify-between">
                          {match.price ? (
                            <div className="text-sm">
                              <span className="text-gray-600">Price: </span>
                              <span className="font-bold text-blue-600">
                                {formatCurrency(match.price)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-sm text-gray-500">View details</div>
                          )}
                          <Button variant="outline" size="sm">
                            Explore
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Pagination */}
              <Pagination
                currentPage={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={pagination.setPage}
                pageSize={pagination.limit}
                onPageSizeChange={pagination.setLimit}
                totalItems={filteredAndSortedMatches.length}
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
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <p className="text-gray-500 mb-2">
                {minScore > 0
                  ? `No matches found with a score of ${minScore}% or higher`
                  : 'No matches available yet'}
              </p>
              <p className="text-sm text-gray-400 mb-4">
                {minScore > 0
                  ? 'Try lowering the minimum score threshold'
                  : 'Post a trip or request to get started'}
              </p>
              <Button
                onClick={() => {
                  if (minScore > 0) {
                    setMinScore(0);
                  } else {
                    router.push('/trips/new');
                  }
                }}
                variant="outline"
              >
                {minScore > 0 ? 'Clear Filter' : 'Post Trip'}
              </Button>
            </Card>
          )}
        </div>
      </div>
    </AuthLayout>
  );
}
