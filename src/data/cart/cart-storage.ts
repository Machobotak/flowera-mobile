/**
 * Keranjang lokal versi lama (AsyncStorage, slot `flowera.cart.v1.<userId>`).
 *
 * Sebelum ada endpoint `/api/user/cart`, keranjang disimpan di perangkat.
 * Sekarang isinya hanya dibaca sekali untuk dipindahkan ke server (lihat
 * `cart-context.tsx`), lalu slotnya dihapus.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_PREFIX = 'flowera.cart.v1.';

function storageKey(userId: number): string {
  return `${KEY_PREFIX}${userId}`;
}

/** Bagian keranjang lama yang dibutuhkan untuk dikirim ulang ke server. */
export interface LegacyCartLine {
  productId: number;
  variantId: number | null;
  addonIds: number[];
  quantity: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toLegacyLine(value: unknown): LegacyCartLine | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.productId !== 'number' ||
    typeof value.quantity !== 'number'
  ) {
    return null;
  }

  const addons = Array.isArray(value.addons) ? value.addons : [];
  return {
    productId: value.productId,
    variantId: typeof value.variantId === 'number' ? value.variantId : null,
    addonIds: addons
      .map((addon) => (isRecord(addon) ? addon.id : null))
      .filter((id): id is number => typeof id === 'number'),
    quantity: Math.min(99, Math.max(1, Math.round(value.quantity))),
  };
}

export async function loadLegacyCart(
  userId: number,
): Promise<LegacyCartLine[]> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(toLegacyLine)
      .filter((line): line is LegacyCartLine => line !== null);
  } catch {
    return [];
  }
}

export async function removeLegacyCart(userId: number): Promise<void> {
  try {
    await AsyncStorage.removeItem(storageKey(userId));
  } catch {
    // Tidak fatal: paling buruk migrasi dicoba lagi lain kali.
  }
}
