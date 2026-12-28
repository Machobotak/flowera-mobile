/**
 * Data beranda sinkron (seed lokal) — dipakai sebagai kondisi awal render
 * sebelum request `GET /api/user/home` selesai, dan sebagai fallback kalau
 * Flowera API tidak bisa dihubungi.
 *
 * Bentuk object-nya sengaja identik dengan hasil mapping response backend
 * (lihat `src/data/api/product-api.ts`) supaya komponen tidak perlu tahu
 * apakah datanya berasal dari seed sinkron atau hasil fetch asinkron.
 *
 * Semua gambar di sini aset lokal, jadi tidak bergantung pada situs lain.
 */

import type { ImageValue } from '@/utils/image-source';

/* ──────────────────────────── Types ──────────────────────────── */

export interface HeroSlide {
  image: number;
  title: string;
  subtitle: string;
  desc: string;
}

export interface ProductCategory {
  id: number;
  title: string;
}

export interface ProductImage {
  image_url: ImageValue;
  isDefault: boolean;
}

export interface Store {
  id: number;
  name: string;
  city: string;
  logo: string | null;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  rating: number;
  /** Tidak tersedia di response `/user/home`; produk dari API tampil "Baru". */
  sold?: number;
  /** Kategori untuk filter lokal sinkron; di API filter lewat endpoint kategori. */
  category_id?: number;
  store: Store | null;
  product_image: ProductImage[];
}

/* ──────────────────────────── Hero ──────────────────────────── */

/** 3 slide ini sama persis dengan HERO_SLIDES di app/(buyer)/page.tsx web. */
export const HERO_SLIDES: HeroSlide[] = [
  {
    image: require('@/assets/images/banner-musim.jpg'),
    title: 'Seasonal Bloom',
    subtitle: 'Collection',
    desc: 'Experience the elegance of hand-picked peonies delivered fresh to your doorstep.',
  },
  {
    image: require('@/assets/images/banner-malam.jpg'),
    title: 'Midnight Grace',
    subtitle: 'Premium',
    desc: 'A luxurious arrangement of deep purple calla lilies and dark burgundy roses.',
  },
  {
    image: require('@/assets/images/banner-senja.jpg'),
    title: 'Golden Hour',
    subtitle: 'Vibrant',
    desc: "Brighten someone's day with sunflowers and blue delphiniums.",
  },
];

/* ──────────────────────────── Stores ──────────────────────────── */

export const STORES: Store[] = [
  { id: 1, name: 'Bloom & Petal', city: 'Jakarta Selatan', logo: null },
  { id: 2, name: 'Rumah Bunga Asri', city: 'Bandung', logo: null },
  { id: 3, name: 'Florist Ayu', city: 'Surabaya', logo: null },
  { id: 4, name: 'Puspa Indah', city: 'Yogyakarta', logo: null },
];

/* ──────────────────────────── Categories ──────────────────────────── */

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  { id: 1, title: 'Anniversary' },
  { id: 2, title: 'Birthday' },
  { id: 3, title: 'Wedding' },
  { id: 4, title: 'Sympathy' },
  { id: 5, title: 'Graduation' },
];

/* ──────────────────────────── Gambar produk ──────────────────────────── */
const IMG = {
  rosePink: require('@/assets/images/seed/mawar-pink.jpg'),
  whiteTulip: require('@/assets/images/seed/tulip-putih.jpg'),
  redRose: require('@/assets/images/seed/mawar-merah.jpg'),
  gerbera: require('@/assets/images/seed/gerbera.jpg'),
  lily: require('@/assets/images/seed/lily.jpg'),
  premiumRose: require('@/assets/images/seed/mawar-premium.jpg'),
  sunflower: require('@/assets/images/seed/matahari.jpg'),
  hydrangea: require('@/assets/images/seed/hydrangea.jpg'),
} as const;

/* ──────────────────────────── Products ──────────────────────────── */

const product = (
  id: number,
  name: string,
  price: number,
  rating: number,
  sold: number,
  categoryId: number,
  store: Store,
  image: ImageValue,
): Product => ({
  id,
  name,
  price,
  rating,
  sold,
  category_id: categoryId,
  store,
  product_image: [{ image_url: image, isDefault: true }],
});

export const PRODUCTS: Product[] = [
  product(1, 'Rosé Romance Bouquet', 385000, 4.9, 124, 1, STORES[0], IMG.rosePink),
  product(2, 'White Tulip Arrangement', 340000, 4.6, 156, 2, STORES[0], IMG.whiteTulip),
  product(3, 'Crimson Rose Bouquet', 420000, 4.8, 265, 1, STORES[3], IMG.redRose),
  product(4, 'Cheerful Gerbera Bouquet', 495000, 4.9, 88, 5, STORES[1], IMG.gerbera),
  product(5, 'Casablanca Lily Bouquet', 275000, 4.8, 203, 2, STORES[1], IMG.lily),
  product(6, 'Elegance Rose Bouquet', 520000, 4.9, 97, 3, STORES[2], IMG.premiumRose),
  product(7, 'Sunny Day Bouquet', 310000, 4.7, 65, 2, STORES[2], IMG.sunflower),
  product(8, 'Blue Hydrangea Vase', 365000, 4.8, 142, 4, STORES[3], IMG.hydrangea),
];
