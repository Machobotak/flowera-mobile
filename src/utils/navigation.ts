import { router, type Href } from 'expo-router';

/**
 * Kembali ke layar sebelumnya; kalau tidak ada riwayat (mis. di web setelah
 * refresh atau membuka URL langsung), pindah ke `fallback` supaya tidak muncul
 * peringatan "GO_BACK was not handled by any navigator".
 */
export function goBackOr(fallback: Href = '/'): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
