/**
 * Model keranjang Flowera — sisi klien.
 *
 * Isi keranjang disimpan di server (`/api/user/cart`, lihat `cart-api.ts`)
 * dan dikonversi ke payload `POST /api/user/order/checkout` saat checkout.
 */

export interface CartAddon {
  id: number;
  title: string;
  price: number;
  image: string | null;
}

export interface CartItem {
  /** ID baris `CART` di server. */
  id: number;
  /** Kunci unik baris untuk UI (= `String(id)`). */
  key: string;
  productId: number;
  variantId: number | null;
  productName: string;
  variantTitle: string | null;
  storeId: number;
  storeName: string;
  /** Harga produk/varian saja (addon dihitung terpisah). */
  unitPrice: number;
  addons: CartAddon[];
  quantity: number;
  /** Berat satuan dalam gram (berat produk, 1000 g bila kosong). */
  weightGram: number;
  image: string | null;
}

export function cartLineTotal(item: CartItem): number {
  const addonsTotal = item.addons.reduce((sum, addon) => sum + addon.price, 0);
  return (item.unitPrice + addonsTotal) * item.quantity;
}

export function cartAddonsTotal(item: CartItem): number {
  return item.addons.reduce((sum, addon) => sum + addon.price, 0);
}
