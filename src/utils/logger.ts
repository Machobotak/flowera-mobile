/**
 * Logging terkontrol per environment.
 *
 * Development (`__DEV__`): detail teknis dicatat ke console untuk debugging.
 * Production: tidak ada yang dicatat, sehingga payload backend, data
 * pengguna, atau detail internal tidak ikut terbawa ke log perangkat.
 */

export function devWarn(...args: unknown[]): void {
  if (__DEV__) console.warn(...args);
}

export function devError(...args: unknown[]): void {
  if (__DEV__) console.error(...args);
}
