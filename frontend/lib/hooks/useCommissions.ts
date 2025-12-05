import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export function useCommissions(from: Date, to: Date, status?: string) {
  const summaryQuery = useQuery({
    queryKey: ['commissions', 'summary', from, to],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: from.toISOString(),
        to: to.toISOString(),
      });

      const response = await api.get(`/commissions/me/summary?${params}`);
      return response.data;
    },
    enabled: !!from && !!to,
  });

  const detailsQuery = useQuery({
    queryKey: ['commissions', 'details', from, to, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: from.toISOString(),
        to: to.toISOString(),
        page: '1',
        limit: '100',
      });

      if (status) {
        params.append('status', status);
      }

      const response = await api.get(`/commissions/me/details?${params}`);
      return response.data;
    },
    enabled: !!from && !!to,
  });

  return {
    summary: summaryQuery.data,
    details: detailsQuery.data,
    isLoading: summaryQuery.isLoading || detailsQuery.isLoading,
    error: summaryQuery.error || detailsQuery.error,
  };
}

export function useTenantCommissions(
  from: Date,
  to: Date,
  userId?: string,
  status?: string,
) {
  return useQuery({
    queryKey: ['commissions', 'tenant', from, to, userId, status],
    queryFn: async () => {
      const params = new URLSearchParams({
        from: from.toISOString(),
        to: to.toISOString(),
      });

      if (userId) {
        params.append('userId', userId);
      }

      if (status) {
        params.append('status', status);
      }

      const response = await api.get(`/commissions/admin/summary?${params}`);
      return response.data;
    },
    enabled: !!from && !!to,
  });
}
