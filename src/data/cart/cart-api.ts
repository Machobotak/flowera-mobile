/**
 * Service keranjang — `flowera-api-mobile/src/user/cart/cart.controller.ts`.
 *
 *   GET    /user/cart          → { status, data: CartView }
 *   POST   /user/cart          body { product_id, product_variant_id?, quantity?, addon_ids? }
 *   PATCH  /user/cart/:id      body { quantity }
 *   DELETE /user/cart/:id
 *   DELETE /user/cart          kosongkan keranjang
 *
 * Semua mutasi membalas isi keranjang terbaru, jadi state klien cukup diganti
 * dengan respons. Harga dihitung server dari database (produk/varian +
 * add-on), bukan dari klien.
 */

import { api, resolveAssetUrl } from '@/data/api/client';
import { logApiError, toUserMessage } from '@/data/api/errors';
import type { CartItem } from '@/data/cart/types';

interface ApiCartAddon {
  id: number;
  name: string;
  price: number;
}

interface ApiCartItem {
  id: number;
  quantity: number;
  price: number;
  sub_total: number;
  product: {
    id: number;
    name: string;
    slug: string;
    price: number;
    weight: number;
    image: string | null;
    store: { id: number; name: string } | null;
  };
  variant: { id: number; title: string; price: number } | null;
  addons: ApiCartAddon[];
}

interface ApiCartView {
  items: ApiCartItem[];
  item_count: number;
  subtotal: number;
}

interface ApiEnvelope<T> {
  status: string;
  message?: string;
  data: T;
}

function mapItem(item: ApiCartItem): CartItem {
  const addons = (item.addons ?? []).map((addon) => ({
    id: addon.id,
    title: addon.name,
    price: Number(addon.price) || 0,
    image: null,
  }));
  const addonsTotal = addons.reduce((sum, addon) => sum + addon.price, 0);

  return {
    id: item.id,
    key: String(item.id),
    productId: item.product.id,
    variantId: item.variant?.id ?? null,
    productName: item.product.name,
    variantTitle: item.variant?.title ?? null,
    storeId: item.product.store?.id ?? 0,
    storeName: item.product.store?.name ?? 'Flowera',
    // `price` dari server sudah termasuk add-on; UI memisahkannya lagi.
    unitPrice: Math.max(0, Number(item.price) - addonsTotal),
    addons,
    quantity: item.quantity,
    weightGram:
      Number(item.product.weight) > 0 ? Number(item.product.weight) : 1000,
    image: resolveAssetUrl(item.product.image),
  };
}

function mapCart(view: ApiCartView | null | undefined): CartItem[] {
  return (view?.items ?? []).map(mapItem);
}

export interface AddCartItemInput {
  productId: number;
  variantId: number | null;
  addonIds: number[];
  quantity: number;
}

export async function fetchCart(signal?: AbortSignal): Promise<CartItem[]> {
  try {
    const { data } = await api.get<ApiEnvelope<ApiCartView>>('/user/cart', {
      signal,
    });
    return mapCart(data.data);
  } catch (error) {
    logApiError('cart:list', error);
    throw new Error(toUserMessage(error, 'Gagal memuat keranjang.'));
  }
}

export async function addCartItem(
  input: AddCartItemInput,
): Promise<CartItem[]> {
  try {
    const { data } = await api.post<ApiEnvelope<ApiCartView>>('/user/cart', {
      product_id: input.productId,
      product_variant_id: input.variantId ?? undefined,
      quantity: input.quantity,
      addon_ids: input.addonIds,
    });
    return mapCart(data.data);
  } catch (error) {
    logApiError('cart:add', error);
    throw new Error(toUserMessage(error, 'Gagal menambahkan ke keranjang.'));
  }
}

export async function updateCartItem(
  cartId: number,
  quantity: number,
): Promise<CartItem[]> {
  try {
    const { data } = await api.patch<ApiEnvelope<ApiCartView>>(
      `/user/cart/${cartId}`,
      { quantity },
    );
    return mapCart(data.data);
  } catch (error) {
    logApiError('cart:update', error);
    throw new Error(toUserMessage(error, 'Gagal mengubah jumlah item.'));
  }
}

export async function removeCartItem(cartId: number): Promise<CartItem[]> {
  try {
    const { data } = await api.delete<ApiEnvelope<ApiCartView>>(
      `/user/cart/${cartId}`,
    );
    return mapCart(data.data);
  } catch (error) {
    logApiError('cart:remove', error);
    throw new Error(toUserMessage(error, 'Gagal menghapus item.'));
  }
}

export async function clearCartRemote(): Promise<void> {
  try {
    await api.delete('/user/cart');
  } catch (error) {
    logApiError('cart:clear', error);
    throw new Error(toUserMessage(error, 'Gagal mengosongkan keranjang.'));
  }
}
