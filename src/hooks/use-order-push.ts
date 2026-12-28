import { useEffect, useEffectEvent } from 'react';

import { subscribeOrderPush } from '@/notifications/notifications';

/** Jalankan `listener` saat push status pesanan masuk ketika aplikasi terbuka. */
export function useOrderPush(listener: () => void): void {
  const onPush = useEffectEvent(listener);

  useEffect(() => subscribeOrderPush(() => onPush()), []);
}
