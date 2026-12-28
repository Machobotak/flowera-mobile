/**
 * Aturan booking: pesanan yang tiba pada tanggal tertentu.
 *
 * Aturannya milik backend (`src/common/helpers/booking.helper.ts`) dan dikirim
 * lewat `booking` pada response `checkout-preview`. Perhitungan di sini hanya
 * supaya kalender tidak menawarkan tanggal yang pasti ditolak server.
 */

import { addDays } from '@/utils/iso-date';

export interface BookingRule {
  /** Hari yang dibutuhkan penjual untuk merangkai sebelum dikirim. */
  preparationDays: number;
  /** Booking paling jauh sekian hari dari hari ini. */
  maxDays: number;
}

export interface BookingRange {
  earliest: string;
  latest: string;
  /** Selisih hari antara mulai merangkai dan tanggal tiba. */
  leadDays: number;
}

/** Dipakai backend bila kurir tidak memberi estimasi lama kirim. */
const DEFAULT_SHIPPING_DAYS = 3;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Tanggal hari ini di Jakarta (`YYYY-MM-DD`), acuan yang dipakai backend. */
export function todayInJakarta(now = Date.now()): string {
  return new Date(now + JAKARTA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Lama kirim terburuk dari teks kurir: `2-3 day` → 3, `6 JAM` → 1. */
export function shippingDays(etd?: string | null): number {
  const numbers = (etd?.match(/\d+/g) ?? []).map(Number);
  if (numbers.length === 0) return DEFAULT_SHIPPING_DAYS;

  const longest = Math.max(...numbers);
  return /jam|hour/i.test(etd ?? '') ? Math.ceil(longest / 24) : longest;
}

/** Rentang tanggal untuk kurir terpilih; beberapa toko mengikuti yang terlama. */
export function getBookingRange(
  rule: BookingRule,
  etds: string[],
  today = todayInJakarta(),
): BookingRange {
  const shipping =
    etds.length > 0 ? Math.max(...etds.map(shippingDays)) : DEFAULT_SHIPPING_DAYS;
  const leadDays = shipping + rule.preparationDays;

  return {
    earliest: addDays(today, leadDays),
    latest: addDays(today, rule.maxDays),
    leadDays,
  };
}

/** Booking yang belum waktunya dirangkai penjual. */
export function isBookingScheduled(
  workStartDate?: string | null,
  today = todayInJakarta(),
): boolean {
  return Boolean(workStartDate && today < workStartDate);
}
