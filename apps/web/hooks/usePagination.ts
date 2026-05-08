import { useState } from 'react';

export interface PaginationState {
  page: number;
  limit: number;
  total: number;
}

export interface UsePaginationReturn {
  page: number;
  limit: number;
  totalPages: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  setTotal: (total: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  canGoNext: boolean;
  canGoPrev: boolean;
  reset: () => void;
}

/**
 * Custom hook for managing pagination state
 * @param initialLimit - Initial items per page (default: 10)
 * @returns Pagination state and controls
 */
export function usePagination(initialLimit: number = 10): UsePaginationReturn {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);
  const [total, setTotal] = useState(0);

  const totalPages = Math.ceil(total / limit);

  const nextPage = () => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  };

  const prevPage = () => {
    if (page > 1) {
      setPage(page - 1);
    }
  };

  const reset = () => {
    setPage(1);
  };

  return {
    page,
    limit,
    totalPages,
    setPage,
    setLimit,
    setTotal,
    nextPage,
    prevPage,
    canGoNext: page < totalPages,
    canGoPrev: page > 1,
    reset,
  };
}
