/**
 * API panel admin (mobile) — padanan halaman `(admin)` di web.
 *
 * Semua endpoint di bawah `/admin/*` dijaga `JwtAuthGuard + RolesGuard`
 * dengan `@Roles('admin')`, jadi layar pemanggil wajib lewat
 * `AdminAccessGate` (role `admin` dari `/auth/me`).
 */

import { api } from '@/data/api/client';

/* ──────────────────────────── Tipe ──────────────────────────── */

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phoneNumber: string;
  avatar: string | null;
  createdAt: string | null;
  isSeller: boolean;
  isAdmin: boolean;
  storeName: string | null;
}

export type StoreType = 'TOKO' | 'MALL';

export interface AdminSeller {
  id: number;
  userId: number | null;
  name: string;
  email: string;
  phoneNumber: string;
  createdAt: string | null;
  store: {
    id: number;
    name: string;
    address: string;
    type: StoreType;
    description: string;
    city: string;
  } | null;
}

export interface AdminOrderItem {
  id: number;
  productName: string;
  variantName: string | null;
  storeName: string | null;
  quantity: number;
  subTotal: number;
  status: string;
}

export interface AdminOrder {
  id: number;
  orderNumber: string;
  status: string;
  total: number;
  buyerName: string;
  buyerEmail: string;
  paymentStatus: string | null;
  paymentMethod: string | null;
  createdAt: string | null;
  items: AdminOrderItem[];
}

export interface AdminCategory {
  id: number;
  title: string;
}

export interface AdminSubCategory {
  id: number;
  title: string;
  categoryId: number | null;
  categoryTitle: string | null;
}

export interface AdminUserInput {
  name: string;
  email: string;
  phoneNumber: string;
  /** Kosong saat edit = password tidak diubah. */
  password: string;
}

export interface AdminSellerInput extends AdminUserInput {
  storeName: string;
  storeAddress: string;
  storeType: StoreType;
  storeDescription: string;
}

/** Biaya layanan per transaksi settlement (sama dengan web: SERVICE_FEE). */
export const ADMIN_SERVICE_FEE = 1000;

/* ──────────────────────────── Helper mapping ──────────────────────────── */

type Raw = Record<string, unknown>;

function asRecord(value: unknown): Raw | null {
  return value && typeof value === 'object' ? (value as Raw) : null;
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

function dataOf(payload: unknown): unknown {
  return asRecord(payload)?.data;
}

function listOf(payload: unknown): Raw[] {
  const data = dataOf(payload);
  return Array.isArray(data)
    ? data.map(asRecord).filter((r): r is Raw => r !== null)
    : [];
}

function mapUser(raw: Raw): AdminUser {
  const seller = asRecord(raw.seller);
  const store = asRecord(seller?.store);
  return {
    id: num(raw.id),
    name: str(raw.name, '-'),
    email: str(raw.email),
    phoneNumber: str(raw.phone_number),
    avatar: str(raw.avatar) || null,
    createdAt: str(raw.createdAt) || null,
    isSeller: seller !== null,
    isAdmin: asRecord(raw.admin) !== null,
    storeName: store ? str(store.name) || null : null,
  };
}

function mapSeller(raw: Raw): AdminSeller {
  const user = asRecord(raw.user);
  const store = asRecord(raw.store);
  return {
    id: num(raw.id),
    userId: user ? num(user.id) : null,
    name: str(user?.name, '-'),
    email: str(user?.email),
    phoneNumber: str(user?.phone_number),
    createdAt: str(raw.createdAt) || null,
    store: store
      ? {
          id: num(store.id),
          name: str(store.name),
          address: str(store.address),
          type: store.type === 'MALL' ? 'MALL' : 'TOKO',
          description: str(store.description),
          city: str(store.city_name) || str(store.city),
        }
      : null,
  };
}

function mapOrder(raw: Raw): AdminOrder {
  const user = asRecord(raw.user_id);
  const payment = asRecord(raw.payment_order);
  const items = Array.isArray(raw.order_item) ? raw.order_item : [];
  return {
    id: num(raw.id),
    orderNumber: str(raw.orderNumber, `#${num(raw.id)}`),
    status: str(raw.status, 'UNPAID'),
    total: num(raw.total),
    buyerName: str(user?.name, 'Pengguna'),
    buyerEmail: str(user?.email),
    paymentStatus: payment ? str(payment.status) || null : null,
    paymentMethod: payment ? str(payment.payment_method) || null : null,
    createdAt: str(raw.createdAt) || null,
    items: items
      .map(asRecord)
      .filter((r): r is Raw => r !== null)
      .map((item) => {
        const product = asRecord(item.product_id);
        const variant = asRecord(item.product_variant_id);
        const store = asRecord(item.store_id);
        return {
          id: num(item.id),
          productName: str(product?.name, 'Produk'),
          variantName: variant ? str(variant.name) || null : null,
          storeName: store ? str(store.name) || null : null,
          quantity: num(item.quantity, 1),
          subTotal: num(item.subTotal),
          status: str(item.status),
        };
      }),
  };
}

/** Field opsional hanya dikirim kalau terisi supaya tidak menimpa data. */
function userPayload(input: AdminUserInput, isEdit: boolean): Raw {
  const body: Raw = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone_number: input.phoneNumber.trim(),
  };
  if (!isEdit || input.password) body.password = input.password;
  return body;
}

function sellerPayload(input: AdminSellerInput, isEdit: boolean): Raw {
  const body = userPayload(input, isEdit);
  if (input.storeName.trim()) {
    body.store_name = input.storeName.trim();
    body.store_address = input.storeAddress.trim();
    body.store_type = input.storeType;
    body.store_description = input.storeDescription.trim();
  }
  return body;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validasi form akun (user/seller); backend tidak memakai ValidationPipe. */
export function validateAccountInput(
  form: AdminUserInput,
  isEdit: boolean,
): string | null {
  if (!form.name.trim()) return 'Nama wajib diisi.';
  if (!EMAIL_PATTERN.test(form.email.trim()))
    return 'Format email tidak valid.';
  if (!isEdit && !form.password) return 'Password wajib diisi.';
  if (form.password && form.password.length < 6) {
    return 'Password minimal 6 karakter.';
  }
  return null;
}

/* ──────────────────────────── Users ──────────────────────────── */

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const res = await api.get('/admin/user');
  return listOf(res.data).map(mapUser);
}

export async function createAdminUser(input: AdminUserInput): Promise<void> {
  await api.post('/admin/user/create', userPayload(input, false));
}

export async function updateAdminUser(
  id: number,
  input: AdminUserInput,
): Promise<void> {
  await api.put(`/admin/user/update/${id}`, userPayload(input, true));
}

export async function deleteAdminUser(id: number): Promise<void> {
  await api.delete(`/admin/user/delete/${id}`);
}

/* ──────────────────────────── Sellers ──────────────────────────── */

export async function fetchAdminSellers(): Promise<AdminSeller[]> {
  const res = await api.get('/admin/seller');
  return listOf(res.data).map(mapSeller);
}

export async function createAdminSeller(
  input: AdminSellerInput,
): Promise<void> {
  await api.post('/admin/seller/create', sellerPayload(input, false));
}

export async function updateAdminSeller(
  id: number,
  input: AdminSellerInput,
): Promise<void> {
  await api.put(`/admin/seller/update/${id}`, sellerPayload(input, true));
}

export async function deleteAdminSeller(id: number): Promise<void> {
  await api.delete(`/admin/seller/delete/${id}`);
}

/* ──────────────────────────── Orders ──────────────────────────── */

export async function fetchAdminOrders(): Promise<AdminOrder[]> {
  const res = await api.get('/admin/order');
  return listOf(res.data).map(mapOrder);
}

/* ──────────────────────────── Kategori ──────────────────────────── */

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  const res = await api.get('/admin/product-categories');
  return listOf(res.data).map((raw) => ({
    id: num(raw.id),
    title: str(raw.title, '-'),
  }));
}

export async function saveAdminCategory(
  title: string,
  id?: number,
): Promise<void> {
  const body = { title: title.trim() };
  if (id === undefined) {
    await api.post('/admin/product-categories/create', body);
  } else {
    await api.put(`/admin/product-categories/update/${id}`, body);
  }
}

export async function deleteAdminCategory(id: number): Promise<void> {
  await api.delete(`/admin/product-categories/delete/${id}`);
}

export async function fetchAdminSubCategories(): Promise<AdminSubCategory[]> {
  const res = await api.get('/admin/sub-product-categories');
  return listOf(res.data).map((raw) => {
    const parent = asRecord(raw.product_categories);
    return {
      id: num(raw.id),
      title: str(raw.title, '-'),
      categoryId: parent ? num(parent.id) : null,
      categoryTitle: parent ? str(parent.title) || null : null,
    };
  });
}

export async function saveAdminSubCategory(
  title: string,
  categoryId: number,
  id?: number,
): Promise<void> {
  // Nama field mengikuti DTO backend: `sub_product_categories_id` = id induk.
  const body = { title: title.trim(), sub_product_categories_id: categoryId };
  if (id === undefined) {
    await api.post('/admin/sub-product-categories/create', body);
  } else {
    await api.put(`/admin/sub-product-categories/update/${id}`, body);
  }
}

export async function deleteAdminSubCategory(id: number): Promise<void> {
  await api.delete(`/admin/sub-product-categories/delete/${id}`);
}

/* ──────────────────────────── Dashboard ──────────────────────────── */

export interface AdminStats {
  users: number;
  sellers: number;
  orders: number;
  settledOrders: number;
  serviceRevenue: number;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const [users, sellers, orders] = await Promise.all([
    fetchAdminUsers(),
    fetchAdminSellers(),
    fetchAdminOrders(),
  ]);
  const settledOrders = orders.filter(
    (o) => o.paymentStatus === 'settlement',
  ).length;
  return {
    // Web menyaring akun tanpa nama ("Unknown").
    users: users.filter((u) => u.name && u.name !== 'Unknown').length,
    sellers: sellers.length,
    orders: orders.length,
    settledOrders,
    serviceRevenue: settledOrders * ADMIN_SERVICE_FEE,
  };
}

/** Pilihan filter status pesanan untuk layar admin. */
export const ADMIN_ORDER_FILTERS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'Semua' },
  { key: 'UNPAID', label: 'Belum Bayar' },
  { key: 'PAID', label: 'Dibayar' },
  { key: 'CONFIRM_SELLER', label: 'Konfirmasi Toko' },
  { key: 'PROSES_PENGERJAAN', label: 'Dikerjakan' },
  { key: 'CONFIRM_USER', label: 'Konfirmasi Pembeli' },
  { key: 'CONFIRM_RECEIVED', label: 'Siap Dikirim' },
  { key: 'DELIVERY', label: 'Dikirim' },
  { key: 'DITERIMA', label: 'Diterima' },
  { key: 'EXPIRED', label: 'Kedaluwarsa' },
  { key: 'CANCELLED', label: 'Dibatalkan' },
];
