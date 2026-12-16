/**
 * Menyimpan gambar QRIS ke galeri perangkat (Android/iOS).
 *
 * Gambar diunduh ke cache dulu dengan ekstensi .png (URL QR Midtrans tidak
 * punya ekstensi, padahal galeri butuh tipe file yang jelas), lalu disalin ke
 * galeri lewat `expo-media-library`. Web memakai `qris-download.web.ts`.
 */

import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';

import { devWarn } from '@/utils/logger';

export type QrisDownloadResult = 'saved' | 'denied' | 'failed';

export async function downloadQris(
  qrUrl: string,
  orderNumber: string,
): Promise<QrisDownloadResult> {
  try {
    const permission = await requestPermissionsAsync(true, ['photo']);
    if (!permission.granted) return 'denied';

    const safeName = orderNumber.replace(/[^a-zA-Z0-9-_]/g, '_');
    const target = new File(Paths.cache, `qris-${safeName}-${Date.now()}.png`);
    const file = await File.downloadFileAsync(qrUrl, target);

    try {
      await Asset.create(file.uri);
    } finally {
      if (file.exists) file.delete();
    }
    return 'saved';
  } catch (error) {
    devWarn('[payment] gagal menyimpan QRIS', error);
    return 'failed';
  }
}
