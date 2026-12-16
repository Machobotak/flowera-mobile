/**
 * Tombol "Pilih lewat peta" untuk form toko — alur sama dengan
 * `address-form-modal.tsx` di profil user:
 *   1. peta dibuka di lokasi terakhir perangkat (tanpa meminta izin),
 *   2. titik yang dipilih di-reverse-geocode lewat Regions API
 *      (`detectRegionFromCoordinates`),
 *   3. hasilnya dikirim ke parent lewat `onDetected` dalam bentuk
 *      `RegionValue` + kode pos + baris alamat.
 *
 * Backend toko tidak menyimpan koordinat, jadi peta hanya dipakai untuk
 * mengisi field wilayah/alamat secara otomatis.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';

import MapPickerModal, {
  type MapCoordinates,
} from '@/components/profile/map-picker-modal';
import {
  EMPTY_REGION,
  type RegionValue,
} from '@/components/seller/region-select';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { detectRegionFromCoordinates } from '@/profile/detect-current-region';

export interface MapLocationResult {
  /** `null` kalau provinsi titik tersebut tidak cocok dengan data wilayah. */
  region: RegionValue | null;
  postalCode: string | null;
  addressLine: string | null;
}

interface MapLocationButtonProps {
  onDetected: (result: MapLocationResult) => void;
  disabled?: boolean;
}

export default function MapLocationButton({
  onDetected,
  disabled,
}: MapLocationButtonProps): React.JSX.Element {
  const [visible, setVisible] = useState(false);
  const [start, setStart] = useState<MapCoordinates | null>(null);

  const handleOpen = async (): Promise<void> => {
    const lastKnown = await Location.getLastKnownPositionAsync({
      maxAge: 15 * 60 * 1000,
    }).catch(() => null);
    setStart(
      lastKnown
        ? {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
          }
        : null,
    );
    setVisible(true);
  };

  /* Peta tetap terbuka selama reverse geocoding berjalan (spinner di tombol
     peta) dan baru ditutup setelah hasilnya diteruskan ke parent. */
  const handleConfirm = async (coordinates: MapCoordinates): Promise<void> => {
    try {
      const detected = await detectRegionFromCoordinates(
        coordinates.latitude,
        coordinates.longitude,
      );

      const region: RegionValue | null = detected.province
        ? {
            ...EMPTY_REGION,
            provinceId: detected.province.id,
            provinceName: detected.province.name,
            cityId: detected.city?.id ?? '',
            cityName: detected.city?.name ?? '',
            districtId: detected.district?.id ?? '',
            districtName: detected.district?.name ?? '',
            villageId: detected.village?.id ?? '',
            villageName: detected.village?.name ?? '',
          }
        : null;

      onDetected({
        region,
        postalCode: detected.postalCode,
        addressLine: detected.addressLine,
      });
      setVisible(false);

      if (!detected.province) {
        Alert.alert(
          'Wilayah Tidak Dikenali',
          'Lokasi ditemukan, tetapi provinsinya tidak cocok dengan data wilayah. Pilih wilayah secara manual.',
        );
      } else if (!detected.city || !detected.district) {
        Alert.alert(
          'Lokasi Terisi Sebagian',
          'Provinsi/kota terisi otomatis. Lengkapi kecamatan dan kelurahan secara manual.',
        );
      }
    } catch (error) {
      Alert.alert(
        'Gagal Mengambil Lokasi',
        error instanceof Error ? error.message : 'Coba lagi.',
      );
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.button, disabled === true && styles.disabled]}
        activeOpacity={0.85}
        disabled={disabled}
        onPress={() => void handleOpen()}
        accessibilityRole="button">
        <MaterialIcons name="map" size={18} color={Colors.secondary} />
        <Text style={styles.label}>Pilih lewat peta</Text>
      </TouchableOpacity>

      {visible ? (
        <MapPickerModal
          initial={start}
          onClose={() => setVisible(false)}
          onConfirm={handleConfirm}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.secondary,
    backgroundColor: Colors.secondaryContainer,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + 2,
  },
  disabled: {
    opacity: 0.6,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.secondary,
  },
});
