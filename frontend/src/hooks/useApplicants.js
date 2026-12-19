import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchApplicants } from '../api/applicantsApi';
import { useDebounce } from './useDebounce';

export function useApplicants({ initialLimit = 10, refreshKey = 0 } = {}) {
  const [applicants, setApplicants] = useState([]);
  const [meta, setMeta] = useState({
    page: 1,
    limit: initialLimit,
    total: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 320);
  const [city, setCity] = useState('all');
  const [emailStatus, setEmailStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(initialLimit);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const hasLoadedOnce = useRef(false);
  const abortControllerRef = useRef(null);

  const loadApplicants = useCallback(async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    if (!hasLoadedOnce.current) {
      setLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);

    try {
      const response = await fetchApplicants(
        {
          search: debouncedSearch,
          city,
          emailStatus,
          page,
          limit,
          sortBy,
          sortOrder,
        },
        controller.signal
      );

      setApplicants(Array.isArray(response.data) ? response.data : []);
      if (response.meta) {
        setMeta(response.meta);
        if (response.meta.totalPages >= 1 && page > response.meta.totalPages) {
          setPage(response.meta.totalPages);
        }
      }
      hasLoadedOnce.current = true;
    } catch (err) {
      if (err?.isCanceled || err?.code === 'ERR_CANCELED' || controller.signal.aborted) {
        return;
      }
      setError(err);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [debouncedSearch, city, emailStatus, page, limit, sortBy, sortOrder]);

  useEffect(() => {
    loadApplicants();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadApplicants, refreshKey]);

  const handleSearchChange = useCallback((value) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  const handleCityChange = useCallback((value) => {
    setCity(value);
    setPage(1);
  }, []);

  const handleEmailStatusChange = useCallback((value) => {
    setEmailStatus(value);
    setPage(1);
  }, []);

  const handleLimitChange = useCallback((value) => {
    setLimit(Number(value));
    setPage(1);
  }, []);

  const handleSort = useCallback(
    (column) => {
      if (sortBy === column) {
        setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortBy(column);
        setSortOrder('asc');
      }
      setPage(1);
    },
    [sortBy]
  );

  const clearFilters = useCallback(() => {
    setSearchInput('');
    setCity('all');
    setEmailStatus('all');
    setPage(1);
  }, []);

  const hasActiveFilters =
    searchInput.trim().length > 0 || city !== 'all' || emailStatus !== 'all';

  return {
    applicants,
    meta,
    searchInput,
    debouncedSearch,
    city,
    emailStatus,
    page,
    limit,
    sortBy,
    sortOrder,
    loading,
    isRefreshing,
    error,
    hasActiveFilters,
    setPage,
    handleSearchChange,
    handleCityChange,
    handleEmailStatusChange,
    handleLimitChange,
    handleSort,
    clearFilters,
    refetch: loadApplicants,
  };
}
