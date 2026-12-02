import { useState, useEffect, useCallback } from 'react';
import type { CurrencyData } from '../types/api';

export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

export interface ApiState<T> {
  data: T | null;
  loading: LoadingState;
  error: string | null;
}

export function useApiData<T>(
  url: string,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  },
) {
  const [state, setState] = useState<ApiState<T>>({
    data: null,
    loading: 'idle',
    error: null,
  });

  const fetchData = useCallback(async () => {
    if (!url || options?.enabled === false) return;

    setState((prev) => ({ ...prev, loading: 'loading', error: null }));

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setState({ data, loading: 'success', error: null });
    } catch (error) {
      setState({
        data: null,
        loading: 'error',
        error: error instanceof Error ? error.message : 'Erro desconhecido',
      });
    }
  }, [url, options?.enabled]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (options?.refetchInterval) {
      const interval = setInterval(fetchData, options.refetchInterval);
      return () => clearInterval(interval);
    }
  }, [fetchData, options?.refetchInterval]);

  const refetch = () => {
    fetchData();
  };

  return { ...state, refetch };
}

export function useCurrencyData(url: string, enabled = true) {
  const { data, loading, error, refetch } = useApiData<Record<string, CurrencyData>>(url, { enabled });

  const currencyData = data ? Object.values(data)[0] : null;

  return {
    data: currencyData,
    loading,
    error,
    refetch,
  };
}
