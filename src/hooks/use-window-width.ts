import { useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';

const subscribe = (): (() => void) => () => undefined;

/**
 * Lebar layar yang aman untuk HTML statis web. HTML itu dibuat tanpa layar
 * (lebar 0), dan React tidak membetulkan style yang berbeda saat halaman
 * diaktifkan. Karena itu render pertama ikut memakai 0, lalu lebar asli
 * dipasang di render berikutnya. Di Android dan iOS lebar asli langsung dipakai.
 */
export function useWindowWidth(): number {
  const { width } = useWindowDimensions();
  const isHydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return isHydrated ? width : 0;
}
