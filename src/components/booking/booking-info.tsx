import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { formatIsoDate } from '@/utils/iso-date';

/** Status sebelum bunga dirangkai; jadwal mulai kerja masih relevan. */
const BEFORE_WORK = ['UNPAID', 'PAID', 'CONFIRM_SELLER'];

interface BookingInfoProps {
  status: string;
  deliveryDate: string | null;
  workStartDate: string | null;
}

/** Jadwal booking pada kartu/detail pesanan; kosong untuk pesanan biasa. */
export function BookingInfo({
  status,
  deliveryDate,
  workStartDate,
}: BookingInfoProps): React.JSX.Element | null {
  const date = formatIsoDate(deliveryDate);
  if (!date) return null;

  const workDate = BEFORE_WORK.includes(status)
    ? formatIsoDate(workStartDate)
    : null;

  return (
    <View style={styles.card}>
      <MaterialIcons name="event-available" size={22} color={Colors.primary} />
      <View style={styles.body}>
        <Text style={styles.date}>Booking, target tiba {date}</Text>
        {workDate ? (
          <Text style={styles.detail}>
            Mulai dirangkai {workDate} supaya bunganya segar.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLow,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  date: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  detail: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.onSurfaceVariant,
  },
});
