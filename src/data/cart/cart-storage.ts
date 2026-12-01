/**
 * Penyimpanan keranjang per akun (AsyncStorage).
 *
 * Backend Flowera belum punya controller `/cart`, jadi isi keranjang hidup di
 * klien. Supaya isi keranjang tidak hilang saat aplikasi ditutup — dan kembali
 * lagi saat akun yang sama login ulang — tiap akun mendapat slot sendiri
 * (`flowera.cart.v1.<userId>`), sehingga keranjang satu akun tidak bocor ke
 * akun lain di perangkat yang sama.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { CartAddon, CartItem } from '@/data/cart/types';

const KEY_PREFIX = 'flowera.cart.v1.';

function storageKey(userId: number): string {
  return `${KEY_PREFIX}${userId}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCartAddon(value: unknown): value is CartAddon {
  return (
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.title === 'string' &&
    typeof value.price === 'number'
  );
}

/** Buang baris yang bentuknya tidak lagi cocok (mis. sisa versi lama). */
function isCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    typeof value.key === 'string' &&
    typeof value.productId === 'number' &&
    typeof value.productName === 'string' &&
    typeof value.storeId === 'number' &&
    typeof value.unitPrice === 'number' &&
    typeof value.quantity === 'number' &&
    Array.isArray(value.addons) &&
    value.addons.every(isCartAddon)
  );
}

export async function loadCart(userId: number): Promise<CartItem[]> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartItem);
  } catch {
    return [];
  }
}

export async function saveCart(
  userId: number,
  items: CartItem[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(storageKey(userId), JSON.stringify(items));
  } catch {
    // Gagal menyimpan tidak boleh mematikan keranjang: isinya tetap hidup di memori.
  }
}
