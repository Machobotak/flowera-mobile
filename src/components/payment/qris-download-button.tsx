import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { downloadQris } from '@/data/payment/qris-download';

interface QrisDownloadButtonProps {
  qrUrl: string;
  orderNumber: string;
}

/** Tombol "Simpan QRIS" — menyimpan gambar QR ke galeri (web: unduh file). */
export function QrisDownloadButton({
  qrUrl,
  orderNumber,
}: QrisDownloadButtonProps): React.JSX.Element {
  const [isSaving, setIsSaving] = useState(false);

  const handlePress = async (): Promise<void> => {
    if (isSaving) return;
    setIsSaving(true);
    const result = await downloadQris(qrUrl, orderNumber);
    setIsSaving(false);

    if (Platform.OS === 'web') return;
    if (result === 'saved') {
      Alert.alert(
        'QRIS Tersimpan',
        'Gambar QRIS sudah disimpan ke galeri. Buka aplikasi e-wallet/mobile banking lalu pilih scan dari galeri.',
      );
    } else if (result === 'denied') {
      Alert.alert(
        'Izin Ditolak',
        'Izinkan Flowera menyimpan foto ke galeri lewat pengaturan perangkat.',
      );
    } else {
      Alert.alert('Gagal Menyimpan', 'QRIS gagal disimpan. Coba lagi.');
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, isSaving && styles.buttonDisabled]}
      activeOpacity={0.7}
      disabled={isSaving}
      accessibilityRole="button"
      accessibilityLabel="Simpan QRIS ke galeri"
      onPress={() => void handlePress()}>
      {isSaving ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <MaterialIcons name="download" size={18} color={Colors.primary} />
      )}
      <Text style={styles.label}>
        {isSaving ? 'Menyimpan…' : 'Simpan QRIS'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    color: Colors.primary,
  },
});
