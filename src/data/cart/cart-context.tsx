/**
 * Cart context Flowera — keranjang milik akun yang login, disimpan di server
 * (`/api/user/cart`, lihat `cart-api.ts`).
 *
 * Dipasang di root layout supaya isi keranjang bertahan saat user berpindah
 * tab (Home → produk → keranjang → checkout).
 *
 * Perubahan jumlah/hapus dibuat optimistis: UI langsung berubah, lalu diganti
 * respons server (sumber kebenaran harga). Kalau request gagal, keranjang
 * dimuat ulang dari server dan errornya diekspos lewat `error`.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { useAuth } from '@/auth/auth-context';
import {
  addCartItem,
  clearCartRemote,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from '@/data/cart/cart-api';
import { loadLegacyCart, removeLegacyCart } from '@/data/cart/cart-storage';
import {
  cartLineTotal,
  type CartAddon,
  type CartItem,
} from '@/data/cart/types';

export interface AddToCartInput {
  productId: number;
  variantId: number | null;
  productName: string;
  variantTitle: string | null;
  storeId: number;
  storeName: string;
  unitPrice: number;
  addons: CartAddon[];
  weightGram: number;
  image: string | null;
  quantity?: number;
}

export interface CartItemOptions {
  variantId: number | null;
  addonIds: number[];
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  /** Sedang memuat keranjang dari server (muat awal / refresh). */
  loading: boolean;
  /** Error terakhir dari server (muat atau ubah keranjang). */
  error: string | null;
  refresh(): Promise<void>;
  /** Melempar `Error` berisi pesan siap tampil bila gagal. */
  addItem(input: AddToCartInput): Promise<void>;
  setQuantity(key: string, quantity: number): void;
  /**
   * Ganti varian/add-on satu baris keranjang. Melempar `Error` berisi pesan
   * siap tampil bila gagal.
   */
  updateOptions(key: string, options: CartItemOptions): Promise<void>;
  removeItem(key: string): void;
  clear(): void;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  itemCount: 0,
  subtotal: 0,
  loading: false,
  error: null,
  refresh: async () => {},
  addItem: async () => {},
  setQuantity: () => {},
  updateOptions: async () => {},
  removeItem: () => {},
  clear: () => {},
});

/** Pindahkan keranjang lokal versi lama ke server (sekali per akun). */
async function migrateLegacyCart(userId: number): Promise<void> {
  const lines = await loadLegacyCart(userId);
  if (lines.length === 0) return;

  for (const line of lines) {
    try {
      await addCartItem(line);
    } catch {
      // Produk/add-on yang sudah tidak ada dilewati saja.
    }
  }
  await removeLegacyCart(userId);
}

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<CartItem[]>([]);
  const [ownerId, setOwnerId] = useState<number | null>(userId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nomor urut mutasi: respons yang datang terlambat (mis. tap +/− cepat)
  // tidak boleh menimpa hasil mutasi yang lebih baru.
  const mutationSeq = useRef(0);
  // Akun aktif untuk callback async (dibaca di luar render).
  const userIdRef = useRef(userId);
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  // Keranjang terikat ke akun: saat keluar/berganti akun tampilan langsung
  // dikosongkan ("reset saat render", tanpa render berantai).
  if (ownerId !== userId) {
    setOwnerId(userId);
    setItems([]);
    setError(null);
  }

  const refresh = useCallback(async (): Promise<void> => {
    const requestedFor = userIdRef.current;
    if (requestedFor === null) return;

    const seq = ++mutationSeq.current;
    setLoading(true);
    try {
      const next = await fetchCart();
      if (userIdRef.current === requestedFor && seq === mutationSeq.current) {
        setItems(next);
        setError(null);
      }
    } catch (cause) {
      if (userIdRef.current === requestedFor) {
        setError(
          cause instanceof Error ? cause.message : 'Gagal memuat keranjang.',
        );
      }
    } finally {
      if (userIdRef.current === requestedFor) setLoading(false);
    }
  }, []);

  // Muat keranjang akun yang login (setelah memindahkan keranjang lama).
  useEffect(() => {
    if (userId === null) return;

    let cancelled = false;
    void migrateLegacyCart(userId).then(() => {
      if (!cancelled) void refresh();
    });

    return () => {
      cancelled = true;
    };
  }, [userId, refresh]);

  /** Jalankan mutasi server; terapkan hasilnya hanya bila masih terbaru. */
  const runMutation = useCallback(
    (request: () => Promise<CartItem[]>): void => {
      const requestedFor = userIdRef.current;
      const seq = ++mutationSeq.current;

      request()
        .then((next) => {
          if (
            userIdRef.current === requestedFor &&
            seq === mutationSeq.current
          ) {
            setItems(next);
            setError(null);
          }
        })
        .catch((cause) => {
          if (userIdRef.current !== requestedFor) return;
          setError(
            cause instanceof Error
              ? cause.message
              : 'Gagal mengubah keranjang.',
          );
          void refresh();
        });
    },
    [refresh],
  );

  const addItem = useCallback(async (input: AddToCartInput): Promise<void> => {
    // Tamu tidak punya keranjang; pemanggil seharusnya sudah mengarahkan
    // ke halaman masuk.
    if (userIdRef.current === null) {
      throw new Error('Masuk dulu untuk menambahkan ke keranjang.');
    }

    const requestedFor = userIdRef.current;
    const seq = ++mutationSeq.current;
    const next = await addCartItem({
      productId: input.productId,
      variantId: input.variantId,
      addonIds: input.addons.map((addon) => addon.id),
      quantity: Math.max(1, input.quantity ?? 1),
    });

    if (userIdRef.current === requestedFor && seq === mutationSeq.current) {
      setItems(next);
      setError(null);
    }
  }, []);

  const removeItem = useCallback(
    (key: string): void => {
      const target = items.find((item) => item.key === key);
      if (!target) return;

      setItems((previous) => previous.filter((item) => item.key !== key));
      runMutation(() => removeCartItem(target.id));
    },
    [items, runMutation],
  );

  const setQuantity = useCallback(
    (key: string, quantity: number): void => {
      const target = items.find((item) => item.key === key);
      if (!target) return;

      if (quantity < 1) {
        removeItem(key);
        return;
      }

      const next = Math.min(99, quantity);
      setItems((previous) =>
        previous.map((item) =>
          item.key === key ? { ...item, quantity: next } : item,
        ),
      );
      runMutation(() => updateCartItem(target.id, next));
    },
    [items, removeItem, runMutation],
  );

  const updateOptions = useCallback(
    async (key: string, options: CartItemOptions): Promise<void> => {
      const target = items.find((item) => item.key === key);
      if (!target) return;

      const sortedIds = (ids: number[]): string =>
        [...ids].sort((a, b) => a - b).join(',');
      const unchanged =
        target.variantId === options.variantId &&
        sortedIds(target.addons.map((addon) => addon.id)) ===
          sortedIds(options.addonIds);
      if (unchanged) return;

      // Backend hanya bisa mengubah jumlah (`PATCH /user/cart/:id`), jadi
      // pilihan baru ditambahkan sebagai baris baru dulu, baru baris lama
      // dihapus — kalau penambahan gagal, item lama tetap utuh.
      const requestedFor = userIdRef.current;
      const seq = ++mutationSeq.current;
      try {
        await addCartItem({
          productId: target.productId,
          variantId: options.variantId,
          addonIds: options.addonIds,
          quantity: target.quantity,
        });
        const next = await removeCartItem(target.id);
        if (userIdRef.current === requestedFor && seq === mutationSeq.current) {
          setItems(next);
          setError(null);
        }
      } catch (cause) {
        if (userIdRef.current === requestedFor) void refresh();
        throw cause instanceof Error
          ? cause
          : new Error('Gagal mengubah pilihan produk.');
      }
    },
    [items, refresh],
  );

  const clear = useCallback((): void => {
    setItems([]);
    runMutation(async () => {
      await clearCartRemote();
      return [];
    });
  }, [runMutation]);

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + cartLineTotal(item), 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      itemCount,
      subtotal,
      loading,
      error,
      refresh,
      addItem,
      setQuantity,
      updateOptions,
      removeItem,
      clear,
    }),
    [
      items,
      itemCount,
      subtotal,
      loading,
      error,
      refresh,
      addItem,
      setQuantity,
      updateOptions,
      removeItem,
      clear,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  return useContext(CartContext);
}
