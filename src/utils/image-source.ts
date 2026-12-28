import type { ImageSource } from 'expo-image';

/** URL dari backend, atau aset lokal hasil `require()`. */
export type ImageValue = string | number;

/** Sumber gambar untuk `expo-image`; logo Flowera bila gambarnya kosong. */
export function imageSource(value?: ImageValue | null): ImageSource | number {
  if (!value) return require('@/assets/images/icon.png') as number;
  return typeof value === 'string' ? { uri: value } : value;
}
