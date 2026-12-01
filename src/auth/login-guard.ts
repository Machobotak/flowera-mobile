/**
 * Gerbang login bersama (keranjang, checkout, seller) — mobile parity dengan
 * blok "Silakan masuk" di web Flowera.
 *
 * Tujuannya: tamu (belum login) yang mencoba membuka fitur ber-akun selalu
 * diarahkan ke `/login` sambil membawa alamat tujuan (`?redirect=`), lalu
 * `login.tsx` mengembalikan mereka ke tujuan itu setelah berhasil masuk.
 */

import { router, type Href } from 'expo-router';

/** Href ke `/login` yang membawa alamat tujuan setelah berhasil masuk. */
export function loginHref(redirectTo?: string): Href {
  return redirectTo
    ? { pathname: '/login', params: { redirect: redirectTo } }
    : '/login';
}

/**
 * Validasi `?redirect=` dari query string sebelum dipakai di `router.replace`.
 * Hanya path internal (`/...`) yang diterima supaya URL eksternal tidak bisa
 * dipakai untuk melempar user keluar aplikasi.
 */
export function safeRedirect(value: string | string[] | undefined): Href {
  const target = Array.isArray(value) ? value[0] : value;
  if (!target || !target.startsWith('/') || target.startsWith('//')) {
    return '/';
  }
  return target as Href;
}

/** Buka halaman login dengan tujuan kembali (dipakai bersama `router.push`). */
export function goToLogin(redirectTo?: string): void {
  router.push(loginHref(redirectTo));
}
