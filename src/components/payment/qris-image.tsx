/**
 * Gambar QRIS yang bisa ditahan (long-press) untuk menyalin / membuka URL
 * gambarnya. Berguna saat Midtrans masih sandbox: pembayaran disimulasikan
 * lewat simulator Midtrans dengan menempelkan "QR code image URL".
 */

import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import React from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type AlertButton,
  type StyleProp,
  type ImageStyle,
} from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

interface QrisImageProps {
  qrUrl: string;
  style: StyleProp<ImageStyle>;
  transition?: number;
}

export function QrisImage({
  qrUrl,
  style,
  transition,
}: QrisImageProps): React.JSX.Element {
  const copyLink = async (): Promise<void> => {
    try {
      await Clipboard.setStringAsync(qrUrl);
      Alert.alert('Link Disalin', 'Link gambar QRIS sudah disalin.');
    } catch {
      Alert.alert('Gagal Menyalin', 'Link QRIS gagal disalin. Coba lagi.');
    }
  };

  const showOptions = (): void => {
    const buttons: AlertButton[] = [{ text: 'Batal', style: 'cancel' }];
    // Web: polyfill Alert hanya mendukung 2 tombol (OK/Cancel).
    if (Platform.OS !== 'web') {
      buttons.push({
        text: 'Buka Link',
        onPress: () => void Linking.openURL(qrUrl),
      });
    }
    buttons.push({ text: 'Salin Link', onPress: () => void copyLink() });

    Alert.alert('Link QRIS', qrUrl, buttons);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        onLongPress={showOptions}
        delayLongPress={400}
        accessibilityRole="imagebutton"
        accessibilityLabel="QRIS pembayaran"
        accessibilityHint="Tahan untuk menyalin link gambar QRIS">
        <Image
          source={{ uri: qrUrl }}
          style={style}
          contentFit="contain"
          transition={transition}
        />
      </Pressable>
      <Text style={styles.hint}>Tahan QR untuk menyalin link gambar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 4,
  },
  hint: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
});
