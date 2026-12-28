/**
 * Token push milik perangkat ini (`src/push/push.controller.ts` di backend):
 *   POST   /api/user/push-token  { token, platform?, device_name? }
 *   DELETE /api/user/push-token  { token }
 *
 * Backend mengirim notifikasi status pesanan ke semua token milik akun, jadi
 * token didaftarkan setelah login dan dilepas saat logout.
 */

import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { api } from '@/data/api/client';
import { logApiError } from '@/data/api/errors';

/** Token yang terakhir berhasil didaftarkan sesi ini. */
let registeredToken: string | null = null;

export async function savePushToken(token: string): Promise<void> {
  const deviceName = [Device.manufacturer, Device.modelName]
    .filter(Boolean)
    .join(' ');

  try {
    await api.post('/user/push-token', {
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      device_name: deviceName || undefined,
    });
    registeredToken = token;
  } catch (error) {
    // Aplikasi tetap bisa dipakai tanpa push; dicoba lagi saat dibuka ulang.
    logApiError('push:register', error);
  }
}

/** Best-effort dan dibatasi 4 detik supaya logout tidak tertahan jaringan. */
export async function removePushToken(): Promise<void> {
  const token = registeredToken;
  if (!token) return;
  registeredToken = null;

  try {
    await api.delete('/user/push-token', { data: { token }, timeout: 4000 });
  } catch (error) {
    logApiError('push:remove', error);
  }
}
