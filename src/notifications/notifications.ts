/**
 * Notifikasi Flowera:
 *   - lokal: konfirmasi registrasi akun;
 *   - push dari server: status pesanan, lewat Expo Push API. Butuh build
 *     sendiri (Expo Go Android tidak mendukung push) dan `google-services.json`.
 *
 * `expo-notifications` dimuat secara lazy: di Expo Go Android SDK 58, membuka
 * project lain dalam sesi Expo Go yang sama bisa menghilangkan native module
 * `ExpoApplication` (expo/expo#54020). Import di level modul membuat seluruh
 * app crash; dengan lazy import, hanya fitur notifikasi yang dinonaktifkan.
 *
 * `expo-notifications` juga tidak mendukung web, jadi semua fungsi di sini
 * no-op di platform tersebut.
 */

import { PermissionStatus } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type * as ExpoNotifications from 'expo-notifications';
import { Platform } from 'react-native';

import { devWarn } from '@/utils/logger';

export type NotificationPermission =
  | 'granted'
  | 'denied'
  | 'undetermined'
  | 'unsupported';

const SUPPORTED = Platform.OS === 'android' || Platform.OS === 'ios';
const ACCOUNT_CHANNEL_ID = 'account';
/** Harus sama dengan `ORDER_CHANNEL_ID` di backend. */
const ORDER_CHANNEL_ID = 'orders';
const IS_EXPO_GO =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
type NotificationsModule = typeof ExpoNotifications;
type NotificationPermissionsStatus =
  ExpoNotifications.NotificationPermissionsStatus;

/** Layar yang bisa dibuka dari tap notifikasi. */
export type NotificationTarget =
  | { screen: 'login' }
  | { screen: 'buyer-order' }
  | { screen: 'seller-order'; orderId: number };

let notificationsPromise: Promise<NotificationsModule | null> | null = null;

/**
 * Muat modul notifikasi sekali per sesi. Gagal dimuat (native module hilang,
 * Expo Go, web) → `null`; pemanggil harus no-op.
 */
function loadNotifications(): Promise<NotificationsModule | null> {
  if (!SUPPORTED) return Promise.resolve(null);

  notificationsPromise ??= import('expo-notifications')
    .then((Notifications) => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      return Notifications;
    })
    .catch((error: unknown) => {
      devWarn('Fitur notifikasi tidak tersedia:', error);
      return null;
    });

  return notificationsPromise;
}

/**
 * Channel wajib dibuat sebelum prompt izin Android 13 bisa muncul, tapi
 * kegagalannya tidak boleh memblokir alur izin/penjadwalan: Expo Go SDK 58
 * melempar NPE dari channel manager (expo/expo#53907). Tanpa channel,
 * notifikasi tetap dikirim lewat fallback channel milik expo-notifications.
 */
let androidChannel: Promise<boolean> | null = null;

function ensureAndroidChannel(
  Notifications: NotificationsModule,
): Promise<boolean> {
  if (Platform.OS !== 'android') return Promise.resolve(false);
  androidChannel ??= createAndroidChannel(Notifications);
  return androidChannel;
}

async function createAndroidChannel(
  Notifications: NotificationsModule,
): Promise<boolean> {
  try {
    await Notifications.setNotificationChannelAsync(ACCOUNT_CHANNEL_ID, {
      name: 'Akun',
      description: 'Pemberitahuan aktivitas akun Flowera.',
      importance: Notifications.AndroidImportance.HIGH,
    });
    // Android tidak menampilkan push yang channel-nya belum ada di perangkat.
    await Notifications.setNotificationChannelAsync(ORDER_CHANNEL_ID, {
      name: 'Pesanan',
      description:
        'Status pesanan: pembayaran, konfirmasi penjual, pengerjaan, dan pengiriman.',
      importance: Notifications.AndroidImportance.HIGH,
    });
    return true;
  } catch (error) {
    devWarn('Channel notifikasi Android tidak tersedia:', error);
    return false;
  }
}

function toPermission(
  Notifications: NotificationsModule,
  status: NotificationPermissionsStatus,
): NotificationPermission {
  if (
    status.granted ||
    status.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL ||
    status.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL
  ) {
    return 'granted';
  }
  return status.status === PermissionStatus.UNDETERMINED
    ? 'undetermined'
    : 'denied';
}

async function readPermission(
  Notifications: NotificationsModule,
): Promise<NotificationPermission> {
  try {
    return toPermission(Notifications, await Notifications.getPermissionsAsync());
  } catch (error) {
    devWarn('Gagal membaca izin notifikasi:', error);
    return 'denied';
  }
}

async function checkAtStartup(): Promise<NotificationPermission> {
  const Notifications = await loadNotifications();
  if (!Notifications) return 'unsupported';

  // Kegagalan channel sudah ditelan di dalam ensureAndroidChannel().
  await ensureAndroidChannel(Notifications);

  try {
    const status = await Notifications.getPermissionsAsync();
    const current = toPermission(Notifications, status);
    if (current === 'granted' || !status.canAskAgain) return current;

    // Belum diizinkan tapi sistem masih membolehkan prompt (undetermined, atau
    // Android 13 yang mengizinkan prompt ulang) → minta izin sekali.
    return toPermission(
      Notifications,
      await Notifications.requestPermissionsAsync(),
    );
  } catch (error) {
    devWarn('Gagal memeriksa izin notifikasi:', error);
    return 'denied';
  }
}

let startupCheck: Promise<NotificationPermission> | null = null;

/**
 * Dipanggil sekali saat aplikasi dibuka: cek izin notifikasi, lalu minta izin
 * bila `canAskAgain` masih true. Hasilnya di-cache agar prompt tidak muncul
 * dua kali per sesi.
 */
export function ensureNotificationPermission(): Promise<NotificationPermission> {
  if (!SUPPORTED) return Promise.resolve('unsupported');
  startupCheck ??= checkAtStartup();
  return startupCheck;
}

/* ──────────────────────────── Push status pesanan ──────────────────────────── */

/**
 * Expo push token perangkat ini, atau `null` bila push tidak tersedia (web,
 * Expo Go Android, izin ditolak, atau FCM belum disiapkan di build ini).
 */
export async function getPushToken(): Promise<string | null> {
  if (Platform.OS === 'android' && IS_EXPO_GO) return null;

  const Notifications = await loadNotifications();
  if (!Notifications) return null;

  // Prompt izin hanya muncul sekali, dari pengecekan saat aplikasi dibuka.
  await ensureNotificationPermission();
  if ((await readPermission(Notifications)) !== 'granted') return null;

  const projectId: unknown = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string') return null;

  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch (error) {
    devWarn('Token push tidak tersedia:', error);
    return null;
  }
}

/** FCM/APNs bisa merotasi token perangkat; Expo token ikut berganti. */
export async function listenForPushTokenChanges(
  onChange: () => void,
): Promise<() => void> {
  if (Platform.OS === 'android' && IS_EXPO_GO) return () => {};

  const Notifications = await loadNotifications();
  if (!Notifications) return () => {};

  const subscription = Notifications.addPushTokenListener(onChange);
  return () => subscription.remove();
}

const orderPushListeners = new Set<() => void>();

/** Dipanggil saat push status pesanan masuk ketika aplikasi terbuka. */
export function subscribeOrderPush(listener: () => void): () => void {
  orderPushListeners.add(listener);
  return () => {
    orderPushListeners.delete(listener);
  };
}

/**
 * `data` notifikasi → layar tujuan. Path `url` dari backend mengikuti rute
 * aplikasi praktikum, jadi tujuan dihitung dari `audience` dan `orderId`.
 */
function readTarget(data: unknown): NotificationTarget | null {
  if (!data || typeof data !== 'object') return null;
  const value = data as Record<string, unknown>;

  if (value.screen === 'login') return { screen: 'login' };
  if (value.type !== 'order_status') return null;
  if (value.audience !== 'seller') return { screen: 'buyer-order' };

  // Data dari FCM bisa tiba sebagai string.
  const orderId = Number(value.orderId);
  return Number.isInteger(orderId) && orderId > 0
    ? { screen: 'seller-order', orderId }
    : null;
}

/**
 * Tangani tap notifikasi, termasuk tap yang membuka aplikasi dari kondisi
 * mati (lewat response terakhir yang disimpan expo-notifications).
 * Mengembalikan fungsi cleanup; no-op bila modul notifikasi tidak tersedia.
 */
export async function listenForNotificationTaps(
  onOpen: (target: NotificationTarget) => void,
): Promise<() => void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return () => {};

  // Listener bisa terpanggil lagi oleh getLastNotificationResponse();
  // identifier mencegah navigasi ganda.
  const handled = new Set<string>();
  const handle = (response: ExpoNotifications.NotificationResponse): void => {
    const id = response.notification.request.identifier;
    if (handled.has(id)) return;
    handled.add(id);

    const target = readTarget(response.notification.request.content.data);
    if (target) onOpen(target);
  };

  const subscription =
    Notifications.addNotificationResponseReceivedListener(handle);
  const receivedSubscription = Notifications.addNotificationReceivedListener(
    (notification) => {
      const target = readTarget(notification.request.content.data);
      if (target && target.screen !== 'login') {
        orderPushListeners.forEach((listener) => listener());
      }
    },
  );

  try {
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      handle(last);
      Notifications.clearLastNotificationResponse();
    }
  } catch (error) {
    devWarn('Gagal membaca tap notifikasi terakhir:', error);
  }

  return () => {
    subscription.remove();
    receivedSubscription.remove();
  };
}

/**
 * Notifikasi lokal "akun berhasil dibuat". Diam saja bila izin belum/tidak
 * diberikan — konfirmasi visual tetap ada lewat banner di halaman login.
 */
export async function notifyAccountCreated(name: string): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;

  try {
    if ((await readPermission(Notifications)) !== 'granted') return;

    const channelReady = await ensureAndroidChannel(Notifications);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Akun berhasil dibuat',
        body:
          name.length > 0
            ? `Selamat bergabung, ${name}. Silakan masuk untuk mulai belanja bunga.`
            : 'Silakan masuk untuk mulai belanja bunga.',
        sound: 'default',
        data: { screen: 'login' },
      },
      trigger:
        Platform.OS === 'android' && channelReady
          ? { channelId: ACCOUNT_CHANNEL_ID }
          : null,
    });
  } catch (error) {
    devWarn('Gagal menampilkan notifikasi registrasi:', error);
  }
}
