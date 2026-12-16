/**
 * Daftar metode pembayaran checkout.
 *
 * `id` dikirim apa adanya sebagai `paymentMethod` ke
 * `POST /api/user/order/checkout` dan harus cocok dengan
 * `SUPPORTED_PAYMENT_METHODS` di backend
 * (`flowera-api-mobile/src/user/order/order.service.ts`).
 *
 * Menambah metode baru: implementasikan di backend, tambahkan entri di sini
 * dengan `available: true`, lalu tampilkan instruksi bayarnya di layar
 * pembayaran checkout. Entri `available: false` tampil sebagai "Segera hadir".
 */

import type MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';

export type PaymentMethodId = 'QRIS' | 'BANK_TRANSFER' | 'EWALLET';

export interface PaymentMethodOption {
  id: PaymentMethodId;
  label: string;
  description: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
  available: boolean;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: 'QRIS',
    label: 'QRIS',
    description: 'Scan pakai GoPay, OVO, DANA, ShopeePay, atau m-banking.',
    icon: 'qr-code-2',
    available: true,
  },
  {
    id: 'BANK_TRANSFER',
    label: 'Transfer Bank (Virtual Account)',
    description: 'Segera hadir',
    icon: 'account-balance',
    available: false,
  },
  {
    id: 'EWALLET',
    label: 'E-Wallet',
    description: 'Segera hadir',
    icon: 'account-balance-wallet',
    available: false,
  },
];

export const DEFAULT_PAYMENT_METHOD: PaymentMethodId =
  PAYMENT_METHODS.find((method) => method.available)?.id ?? 'QRIS';

export function getPaymentMethod(id: string): PaymentMethodOption | undefined {
  return PAYMENT_METHODS.find((method) => method.id === id);
}
