/**
 * Tanggal kalender tanpa zona waktu (`YYYY-MM-DD`), dipakai fitur booking.
 *
 * `new Date('2027-01-20')` dibaca sebagai UTC dan bisa mundur sehari, jadi
 * komponen tanggalnya dibangun manual. Tanpa `Intl`, sama seperti `format.ts`.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** `YYYY-MM-DD` → `Date` tengah malam waktu lokal; null bila tidak valid. */
export function parseIsoDate(value?: string | null): Date | null {
  const match = ISO_DATE.exec(value?.trim() ?? '');
  if (!match) return null;

  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);

  // Tolak tanggal mustahil (mis. 2027-02-30) yang digeser `Date` ke bulan lain.
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** `2027-01-20` → `20 Januari 2027`; null bila tanggalnya tidak valid. */
export function formatIsoDate(value?: string | null): string | null {
  const date = parseIsoDate(value);
  return date
    ? `${date.getDate()} ${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`
    : null;
}

export function addDays(isoDate: string, days: number): string {
  const date = parseIsoDate(isoDate);
  if (!date) return isoDate;
  return toIsoDate(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + days),
  );
}
