/**
 * HTTP client terpusat Flowera API (NestJS + Supabase/PostgreSQL, global
 * prefix `/api`).
 *
 * Semua request ke backend harus lewat instance `api` ini supaya base URL,
 * credentials, dan header auth konsisten — URL backend tidak ditulis ulang
 * di component (nilainya dari `.env`, lihat `EXPO_PUBLIC_API_URL`).
 *
 * Mekanisme auth backend (`flowera-api-mobile/src/auth/auth.controller.ts`):
 * token dikirim di body JSON (`accessToken`, `refreshToken`) DAN diset sebagai
 * cookie httpOnly. Cookie jar native tidak dijamin bertahan lintas restart
 * aplikasi, jadi token juga dikirim ulang sebagai header:
 *   - `Authorization: Bearer <accessToken>` — dibaca `JwtAuthGuard` dan
 *     strategi passport (`jwt-access.strategy.ts`, `jwt-refresh.strategy.ts`).
 *     Ini jalur yang dipakai web: browser menolak `Cookie` manual, dan cookie
 *     httpOnly dari API (origin lain, `SameSite=Lax`) tidak ikut terkirim.
 *   - `Cookie: accessToken=...; refreshToken=...` (khusus native).
 *
 * Access token hanya berlaku 15 menit. Saat server membalas 401, token diganti
 * sekali lewat `POST /auth/refresh` lalu request asli diulang.
 */

import {
  create,
  isAxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { clearSession, getSession, setSession } from '@/auth/session-storage';

/** Dipakai bila `.env` tidak ada, supaya aplikasi tetap punya data. */
const DEFAULT_API_URL = 'https://flowera-api-production.up.railway.app/api';

const URL_PATTERN = /^(https?:)\/\/([^/:?#]+)(:\d+)?(.*)$/i;

/** Loopback / alamat LAN privat — host yang hanya berarti di jaringan lokal. */
function isLocalHost(host: string): boolean {
  return (
    host === 'localhost' ||
    /^(?:127\.|10\.|192\.168\.|169\.254\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(
      host,
    )
  );
}

/** Host dev server (Metro) tempat bundle dimuat. */
function getDevServerHost(): string | null {
  const hostUri =
    Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  if (hostUri) return hostUri.replace(/^[a-z]+:\/\//i, '').split(':')[0] || null;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.location.hostname || null;
  }

  return null;
}

/**
 * `EXPO_PUBLIC_API_URL` → base URL final (dengan `/api`, tanpa trailing slash).
 *
 * Saat development dan URL menunjuk host lokal, hanya protokol, port, dan
 * path yang dipakai; host-nya `EXPO_PUBLIC_API_HOST` kalau diisi, kalau tidak
 * host dev server Metro. URL publik (backend remote) dan build release
 * dipakai apa adanya.
 */
function resolveApiUrl(): string {
  const raw = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).replace(
    /\/+$/,
    '',
  );
  if (!__DEV__) return raw;

  const match = URL_PATTERN.exec(raw);
  if (!match) return raw;

  const [, protocol, host, port = '', rest] = match;
  if (!isLocalHost(host)) return raw;

  const forcedHost = process.env.EXPO_PUBLIC_API_HOST?.trim();
  const nextHost = forcedHost || getDevServerHost() || host;

  return `${protocol}//${nextHost}${port}${rest}`;
}

/** Base URL API, sudah termasuk `/api`, tanpa trailing slash. */
export const API_URL = resolveApiUrl();

/** Origin API (tanpa `/api`) — tempat backend menyajikan `/uploads/...`. */
export const API_BASE_URL = API_URL.replace(/\/api$/i, '');

/**
 * Ubah path gambar dari backend menjadi URL absolut. URL absolut dibiarkan.
 *
 *   - `/uploads/...` (upload lokal lama) → disajikan statis di origin API.
 *   - selain itu (`products/x.jpg`, `stores/x.jpg`, …) adalah key storage →
 *     `GET /api/files/<key>`. Dulu key ini ditempel langsung ke origin API
 *     (`/products/x.jpg`) sehingga 404.
 */
export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^(https?:|data:|blob:|file:)/i.test(path)) return path;

  if (/^\/?uploads\//i.test(path)) {
    return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  return resolveStorageUrl(path);
}

/**
 * Base URL file storage (gambar produk, logo toko, avatar, bukti).
 *
 * Backend menyimpan `image_url`/`STORE.LOGO` sebagai key relatif ke bucket
 * (`/products/x.jpg`, `stores/x.jpg`) dan menyajikannya lewat
 * `GET /api/files/<key>`, karena endpoint S3 biasanya tidak terjangkau dari
 * perangkat. Development selalu mengikuti origin API; build release memakai
 * `EXPO_PUBLIC_FILE_URL` kalau diisi (mis. CDN terpisah).
 */
const RELEASE_FILE_URL = process.env.EXPO_PUBLIC_FILE_URL?.trim();

export const STORAGE_BASE_URL = (
  !__DEV__ && RELEASE_FILE_URL ? RELEASE_FILE_URL : `${API_URL}/files`
).replace(/\/+$/, '');

/** Key objek storage → URL absolut. */
export function resolveStorageUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;

  return `${STORAGE_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

let tokens: AuthTokens | null = null;

/**
 * Simpan token di memori (bukan secure store) supaya interceptor bisa
 * menyisipkan header secara sinkron. Persistensinya ditangani
 * `src/auth/session-storage.ts`.
 */
export function setAuthTokens(next: AuthTokens | null): void {
  tokens = next;
}

export const api: AxiosInstance = create({
  baseURL: API_URL,
  timeout: 15000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (!tokens) return config;

  config.headers.Authorization = `Bearer ${tokens.accessToken}`;
  if (Platform.OS !== 'web') {
    config.headers.Cookie = `accessToken=${tokens.accessToken}; refreshToken=${tokens.refreshToken}`;
  }

  return config;
});

/* ──────────────────────────── Perpanjangan sesi ──────────────────────────── */

/** 401 dari endpoint ini berarti kredensialnya salah, bukan token kedaluwarsa. */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/register', '/auth/logout'];

let onSessionExpired: (() => void) | null = null;

/** Didaftarkan `AuthProvider` supaya UI ikut keluar saat sesi habis. */
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

let refreshRequest: Promise<AuthTokens | null> | null = null;

async function requestNewTokens(current: AuthTokens): Promise<AuthTokens | null> {
  try {
    // Tanpa instance `api` supaya interceptor tidak memicu refresh berulang.
    const { data } = await create({ baseURL: API_URL, timeout: 15000 }).post<
      Partial<AuthTokens>
    >('/auth/refresh', null, {
      headers: {
        Authorization: `Bearer ${current.refreshToken}`,
        ...(Platform.OS === 'web'
          ? {}
          : { Cookie: `refreshToken=${current.refreshToken}` }),
      },
    });
    // User sudah logout atau berganti akun selama request berjalan.
    if (tokens?.refreshToken !== current.refreshToken) return null;
    if (!data.accessToken || !data.refreshToken) return null;

    const next: AuthTokens = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    };
    tokens = next;

    const session = await getSession();
    if (session) await setSession({ ...session, ...next });
    return next;
  } catch (error) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const rejected = status === 401 || status === 403;

    // Gangguan jaringan tidak mengakhiri sesi; hanya penolakan server.
    if (rejected && tokens?.refreshToken === current.refreshToken) {
      tokens = null;
      await clearSession();
      onSessionExpired?.();
    }
    return null;
  }
}

/** Satu refresh dipakai bersama oleh semua request yang gagal bersamaan. */
function refreshTokens(current: AuthTokens): Promise<AuthTokens | null> {
  refreshRequest ??= requestNewTokens(current).finally(() => {
    refreshRequest = null;
  });
  return refreshRequest;
}

type RetriableConfig = InternalAxiosRequestConfig & { retried?: boolean };

api.interceptors.response.use(undefined, async (error: unknown) => {
  if (!isAxiosError(error) || error.response?.status !== 401) throw error;

  const config = error.config as RetriableConfig | undefined;
  const current = tokens;
  if (
    !config ||
    config.retried ||
    !current ||
    NO_REFRESH_PATHS.includes(config.url ?? '')
  ) {
    throw error;
  }

  // Token bisa sudah diganti request lain sejak request ini dikirim.
  const usedLatest =
    config.headers.Authorization === `Bearer ${current.accessToken}`;
  const next = usedLatest ? await refreshTokens(current) : current;
  if (!next) throw error;

  config.retried = true;
  return api.request(config);
});
