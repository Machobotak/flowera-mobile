import { useEffect } from 'react';

import { useAuth } from '@/auth/auth-context';
import { savePushToken } from '@/data/push/push-api';
import {
  getPushToken,
  listenForPushTokenChanges,
} from '@/notifications/notifications';

/**
 * Mendaftarkan token push perangkat ke akun yang sedang login, dan ulang bila
 * token perangkat berganti. Token dilepas saat logout (`auth-context.tsx`).
 */
export function PushRegistrar(): null {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  useEffect(() => {
    if (userId === null) return undefined;

    let active = true;
    // Mengambil token bisa memicu listener di bawah; `busy` mencegah putaran.
    let busy = false;
    const register = async (): Promise<void> => {
      if (busy) return;
      busy = true;
      const token = await getPushToken();
      if (token && active) await savePushToken(token);
      busy = false;
    };

    void register();

    let unsubscribe: (() => void) | undefined;
    void listenForPushTokenChanges(() => void register()).then((cleanup) => {
      if (active) unsubscribe = cleanup;
      else cleanup();
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [userId]);

  return null;
}
