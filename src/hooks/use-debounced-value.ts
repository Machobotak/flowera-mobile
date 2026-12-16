import { useEffect, useState } from 'react';

/**
 * Nilai yang baru ikut berubah setelah `value` diam selama `delayMs`.
 * Dipakai checkout supaya tap +/− beruntun tidak memicu hitung ongkir
 * berulang kali.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
