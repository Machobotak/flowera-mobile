/**
 * Pilihan waktu pengiriman di checkout: secepatnya atau booking tanggal.
 *
 * Hanya dirender bila backend mengirim aturan booking, jadi tanggal tidak
 * pernah diabaikan diam-diam oleh server yang belum mendukungnya.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { DatePickerSheet } from '@/components/booking/date-picker';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import type { BookingRange } from '@/data/order/booking';
import { addDays, formatIsoDate, parseIsoDate } from '@/utils/iso-date';

interface DeliveryScheduleProps {
  range: BookingRange;
  enabled: boolean;
  date: string;
  error: string | null;
  disabled: boolean;
  onToggle: (enabled: boolean) => void;
  onSelectDate: (isoDate: string) => void;
}

export function DeliverySchedule({
  range,
  enabled,
  date,
  error,
  disabled,
  onToggle,
  onSelectDate,
}: DeliveryScheduleProps): React.JSX.Element {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <>
      <Option
        title="Kirim secepatnya"
        detail="Dirangkai setelah penjual mengonfirmasi pesanan."
        selected={!enabled}
        disabled={disabled}
        onPress={() => onToggle(false)}
      />
      <Option
        title="Booking tanggal"
        detail={`Untuk acara tertentu, sampai ${formatIsoDate(range.latest)}.`}
        selected={enabled}
        disabled={disabled}
        onPress={() => onToggle(true)}
      />

      {enabled ? (
        <View style={styles.booking}>
          <Text style={styles.label}>Target tiba</Text>
          <TouchableOpacity
            style={styles.dateField}
            activeOpacity={0.8}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Pilih tanggal booking"
            onPress={() => setPickerOpen(true)}>
            <Text style={[styles.dateValue, !date && styles.placeholder]}>
              {formatIsoDate(date) ?? 'Pilih tanggal'}
            </Text>
            <MaterialIcons name="event" size={20} color={Colors.primary} />
          </TouchableOpacity>

          {date && error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <Text style={styles.detail}>
              {date
                ? `Mulai dirangkai ${formatIsoDate(addDays(date, -range.leadDays))} supaya bunganya segar.`
                : `Paling cepat ${formatIsoDate(range.earliest)} dengan kurir ini.`}
            </Text>
          )}
          <Text style={styles.detail}>
            Booking dibayar lunas sekarang dan tidak bisa dibatalkan lewat
            aplikasi. Tanggal tiba adalah target karena pengiriman memakai kurir.
          </Text>
        </View>
      ) : null}

      <DatePickerSheet
        visible={pickerOpen}
        value={date}
        minimumDate={parseIsoDate(range.earliest) ?? undefined}
        maximumDate={parseIsoDate(range.latest) ?? undefined}
        onCancel={() => setPickerOpen(false)}
        onSelect={(next) => {
          setPickerOpen(false);
          onSelectDate(next);
        }}
      />
    </>
  );
}

function Option({
  title,
  detail,
  selected,
  disabled,
  onPress,
}: {
  title: string;
  detail: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <TouchableOpacity
      style={[styles.option, selected && styles.optionActive]}
      activeOpacity={0.8}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      onPress={onPress}>
      <View style={styles.optionBody}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <MaterialIcons
        name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
        size={20}
        color={selected ? Colors.primary : Colors.outline}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
  },
  optionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceContainerLow,
  },
  optionBody: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  booking: {
    gap: Spacing.one,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  dateValue: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    color: Colors.onSurface,
  },
  placeholder: {
    color: Colors.outline,
  },
  detail: {
    fontFamily: Fonts.body,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.onSurfaceVariant,
  },
  error: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    lineHeight: 16,
    color: Colors.error,
  },
});
