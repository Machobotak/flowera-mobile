/**
 * Layar fallback saat terjadi error render yang tidak tertangani.
 *
 * Dipasang lewat export `ErrorBoundary` di `app/_layout.tsx` (Expo Router),
 * sehingga crash di komponen mana pun tidak membuat aplikasi force close.
 * Pengguna hanya melihat pesan aman + tombol pemulihan; detail teknis
 * (message / stack) hanya dicatat dan ditampilkan saat development.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ErrorBoundaryProps } from 'expo-router';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { devError } from '@/utils/logger';

export default function AppErrorFallback({ error, retry }: ErrorBoundaryProps) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    // Kalau error terjadi sebelum splash ditutup, layar ini tetap harus terlihat.
    void SplashScreen.hideAsync().catch(() => undefined);
    devError('[app] error tidak tertangani', error);
  }, [error]);

  const goHome = () => {
    void retry().then(() => {
      if (router.canDismiss()) router.dismissAll();
      router.replace('/');
    });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 32 },
      ]}>
      <View style={styles.iconWrap}>
        <MaterialIcons name="error-outline" size={40} color={Colors.primary} />
      </View>

      <Text style={styles.title}>Terjadi kesalahan</Text>
      <Text style={styles.message}>
        Halaman ini tidak dapat ditampilkan. Coba muat ulang, atau kembali ke
        beranda.
      </Text>

      {__DEV__ ? (
        <Text style={styles.devDetail} selectable>
          {error.message}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => void retry()}
        style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
        <Text style={styles.primaryLabel}>Coba Lagi</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={goHome}
        style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
        <Text style={styles.secondaryLabel}>Kembali ke Beranda</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryFixed,
    marginBottom: 8,
  },
  title: {
    fontFamily: Fonts.headline,
    fontSize: 24,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  message: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 360,
  },
  devDetail: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.error,
    backgroundColor: Colors.errorContainer,
    padding: 12,
    borderRadius: 8,
    alignSelf: 'stretch',
    maxWidth: 480,
  },
  primary: {
    marginTop: 12,
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  primaryLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.onPrimary,
  },
  secondary: {
    alignSelf: 'stretch',
    maxWidth: 360,
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  secondaryLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.primary,
  },
  pressed: { opacity: 0.8 },
});
