import { Alert, Platform, type AlertButton } from 'react-native';

/**
 * Di react-native-web `Alert.alert` adalah no-op: dialog tidak muncul dan
 * callback `onPress` tombol tidak pernah dipanggil (mis. konfirmasi logout).
 * Polyfill ini memetakan Alert.alert ke dialog bawaan browser:
 *   - 0–1 tombol → window.alert, lalu onPress tombol (kalau ada)
 *   - ≥2 tombol  → window.confirm; OK = tombol non-cancel terakhir,
 *                  Batal = tombol ber-style 'cancel' (atau tombol pertama)
 * Di native tidak melakukan apa-apa.
 */
export function installWebAlertPolyfill(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  Alert.alert = (title, message, buttons, options) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const list: AlertButton[] = buttons ?? [];

    if (list.length <= 1) {
      window.alert(text);
      list[0]?.onPress?.();
      return;
    }

    const cancelButton =
      list.find((button) => button.style === 'cancel') ?? list[0];
    const confirmButton =
      [...list].reverse().find((button) => button !== cancelButton) ??
      list[list.length - 1];

    if (window.confirm(text)) {
      confirmButton.onPress?.();
    } else {
      cancelButton.onPress?.();
      options?.onDismiss?.();
    }
  };
}
