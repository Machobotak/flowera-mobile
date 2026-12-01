/**
 * Cart context Flowera — state keranjang sisi klien (lihat catatan di
 * `src/data/cart/types.ts`: backend belum punya controller `/cart`).
 *
 * Dipasang di root layout supaya isi keranjang bertahan saat user berpindah
 * tab (Home → produk → keranjang → checkout).
 */

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { useAuth } from '@/auth/auth-context';
import { loadCart, saveCart } from '@/data/cart/cart-storage';
import {
  cartLineTotal,
  type CartAddon,
  type CartItem,
} from '@/data/cart/types';

export function buildCartKey(
  productId: number,
  variantId: number | null,
  addons: CartAddon[],
): string {
  const addonIds = addons
    .map((addon) => addon.id)
    .sort((a, b) => a - b)
    .join(',');
  return `${productId}:${variantId ?? 0}:${addonIds}`;
}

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

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem(input: AddToCartInput): void;
  setQuantity(key: string, quantity: number): void;
  removeItem(key: string): void;
  clear(): void;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  itemCount: 0,
  subtotal: 0,
  addItem: () => {},
  setQuantity: () => {},
  removeItem: () => {},
  clear: () => {},
});

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<CartItem[]>([]);
  const [ownerId, setOwnerId] = useState<number | null>(userId);
  const [hydrated, setHydrated] = useState(false);

  // Keranjang terikat ke akun: begitu user keluar (atau berganti akun),
  // tampilan langsung dikosongkan supaya isinya tidak terbawa ke sesi
  // berikutnya. Pola "reset saat render" dipakai agar tidak memicu render
  // berantai; isi asli akun tetap tersimpan di AsyncStorage dan dimuat lagi
  // saat akun itu login kembali.
  if (ownerId !== userId) {
    setOwnerId(userId);
    setItems([]);
    setHydrated(false);
  }

  // Muat isi keranjang milik akun yang sedang login.
  useEffect(() => {
    if (userId === null) return;

    let cancelled = false;
    void loadCart(userId).then((stored) => {
      if (cancelled) return;
      // Item yang sempat ditambahkan sebelum hidrasi selesai menang.
      setItems((current) => (current.length > 0 ? current : stored));
      setHydrated(true);
    });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Simpan tiap perubahan ke slot akun tersebut.
  useEffect(() => {
    if (!hydrated || userId === null) return;
    void saveCart(userId, items);
  }, [hydrated, userId, items]);

  const addItem = (input: AddToCartInput): void => {
    // Jaring pengaman terakhir: tamu tidak boleh punya isi keranjang, walau
    // pemanggil lupa memeriksa `useAuth()` lebih dulu.
    if (!user) return;

    const quantity = Math.max(1, input.quantity ?? 1);
    const key = buildCartKey(input.productId, input.variantId, input.addons);

    setItems((previous) => {
      const existing = previous.find((item) => item.key === key);
      if (existing) {
        return previous.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(99, item.quantity + quantity) }
            : item,
        );
      }

      return [
        ...previous,
        {
          key,
          productId: input.productId,
          variantId: input.variantId,
          productName: input.productName,
          variantTitle: input.variantTitle,
          storeId: input.storeId,
          storeName: input.storeName,
          unitPrice: input.unitPrice,
          addons: input.addons,
          quantity,
          weightGram: input.weightGram,
          image: input.image,
        },
      ];
    });
  };

  const setQuantity = (key: string, quantity: number): void => {
    if (quantity < 1) {
      setItems((previous) => previous.filter((item) => item.key !== key));
      return;
    }

    setItems((previous) =>
      previous.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(99, quantity) } : item,
      ),
    );
  };

  const removeItem = (key: string): void => {
    setItems((previous) => previous.filter((item) => item.key !== key));
  };

  const clear = (): void => {
    setItems([]);
  };

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );
  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + cartLineTotal(item), 0),
    [items],
  );

  return (
    <CartContext.Provider
      value={{ items, itemCount, subtotal, addItem, setQuantity, removeItem, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  return useContext(CartContext);
}
