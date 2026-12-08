import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ENV } from '@/config/environment';
import { platformContentService } from '@/services/admin/platformContentService';

/** Both chat surfaces share one cached image and one polling request. */
export function useGuataAvatar() {
  const client = useQueryClient();
  const { data } = useQuery({
    queryKey: ['guata-avatar'],
    queryFn: async () => {
      const rows = await platformContentService.getContent(['guata_avatar_url']);
      return rows[0]?.content_value || ENV.GUATA.AVATAR_URL;
    },
    staleTime: 30000,
    refetchInterval: 30000,
  });
  useEffect(() => {
    const refresh = (event: Event) => {
      if ((event as CustomEvent<{ key?: string }>).detail?.key === 'guata_avatar_url') {
        void client.invalidateQueries({ queryKey: ['guata-avatar'] });
      }
    };
    window.addEventListener('logo-updated', refresh);
    return () => window.removeEventListener('logo-updated', refresh);
  }, [client]);
  return data || ENV.GUATA.AVATAR_URL;
}