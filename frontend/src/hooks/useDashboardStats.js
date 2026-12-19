import { useCallback, useEffect, useState } from 'react';
import {
  checkApiHealth,
  fetchCities,
  fetchDashboardStats,
} from '../api/applicantsApi';

const EMPTY_STATS = {
  totalApplicants: 0,
  validEmails: 0,
  invalidEmails: 0,
  totalCities: 0,
  totalImports: 0,
  totalDuplicatesRemoved: 0,
  totalDuplicatesInFile: 0,
  totalDuplicatesInDb: 0,
  lastImport: null,
};

export function useDashboardStats(refreshKey = 0) {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dbStatus, setDbStatus] = useState({ state: 'checking', label: 'Checking DB…' });

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const healthRes = await checkApiHealth();
      setDbStatus({
        state: 'online',
        label: `PostgreSQL: ${healthRes.data?.database || 'Connected'}`,
      });
    } catch (healthErr) {
      setDbStatus({
        state: 'offline',
        label: 'Database Offline',
      });
      setError(healthErr);
      setLoading(false);
      return;
    }

    try {
      const [statsRes, citiesRes] = await Promise.all([
        fetchDashboardStats(),
        fetchCities(),
      ]);
      setStats(statsRes.data || EMPTY_STATS);
      setCities(Array.isArray(citiesRes.data) ? citiesRes.data : []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, refreshKey]);

  return {
    stats,
    cities,
    loading,
    error,
    dbStatus,
    refetch: loadStats,
  };
}
