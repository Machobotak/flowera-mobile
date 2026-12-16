import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { logApiError, toUserMessage } from '@/data/api/errors';

/**
 * Muat data admin setiap layar fokus + pull-to-refresh.
 * Respons yang datang terlambat (setelah reload berikutnya) diabaikan.
 */
export function useAdminResource<T>(
  scope: string,
  fetcher: () => Promise<T>,
): {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: (mode?: 'initial' | 'refresh') => Promise<void>;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  const reload = useCallback(
    async (mode: 'initial' | 'refresh' = 'initial') => {
      const current = ++seq.current;
      if (mode === 'refresh') setRefreshing(true);
      try {
        const next = await fetcher();
        if (current !== seq.current) return;
        setData(next);
        setError(null);
      } catch (err) {
        if (current !== seq.current) return;
        logApiError(scope, err);
        setError(toUserMessage(err, 'Gagal memuat data admin.'));
      } finally {
        if (current === seq.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [fetcher, scope],
  );

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data, loading, refreshing, error, reload };
}
