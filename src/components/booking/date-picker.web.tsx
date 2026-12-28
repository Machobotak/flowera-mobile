import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { MONTHS_LONG, parseIsoDate, toIsoDate } from '@/utils/iso-date';

/** Tanggal awal saat pengguna belum pernah memilih apa pun. */
const FALLBACK_DATE = new Date(2000, 0, 1);

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export interface DatePickerSheetProps {
  visible: boolean;
  /** Tanggal terpilih, format `YYYY-MM-DD`. */
  value?: string | null;
  minimumDate?: Date;
  maximumDate?: Date;
  onCancel: () => void;
  onSelect: (isoDate: string) => void;
}

/** Sel kalender Senin–Minggu; `null` mengisi hari di luar bulan berjalan. */
function buildMonth(month: Date): (Date | null)[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const leading = (first.getDay() + 6) % 7;
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: leading }, () => null);

  for (let day = 1; day <= lastDay; day += 1) {
    cells.push(new Date(month.getFullYear(), month.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}


/**
 * Pemilih tanggal untuk web.
 *
 * `@expo/ui` tidak menyediakan picker di web (komponennya `null`), jadi kalender
 * bulanan ini dirender dengan komponen React Native biasa dan tetap memakai
 * tema aplikasi.
 */
export function DatePickerSheet({
  visible,
  value,
  minimumDate,
  maximumDate,
  onCancel,
  onSelect,
}: DatePickerSheetProps): React.JSX.Element {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onCancel}>
        {visible ? (
          <Calendar
            value={value}
            minimumDate={minimumDate}
            maximumDate={maximumDate}
            onCancel={onCancel}
            onSelect={onSelect}
          />
        ) : null}
      </TouchableOpacity>
    </Modal>
  );
}

function Calendar({
  value,
  minimumDate,
  maximumDate,
  onCancel,
  onSelect,
}: Omit<DatePickerSheetProps, 'visible'>): React.JSX.Element {
  const selected = parseIsoDate(value);
  const [month, setMonth] = useState<Date>(() => {
    const base = selected ?? minimumDate ?? FALLBACK_DATE;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const cells = buildMonth(month);
  const selectedIso = selected ? toIsoDate(selected) : '';
  const todayIso = toIsoDate(new Date());
  const maxIso = maximumDate ? toIsoDate(maximumDate) : '';
  const minIso = minimumDate ? toIsoDate(minimumDate) : '';
  const previousDisabled = minIso !== '' && toIsoDate(month) <= minIso;
  const nextDisabled =
    maxIso !== '' &&
    toIsoDate(new Date(month.getFullYear(), month.getMonth() + 1, 1)) > maxIso;

  const shift = (delta: number): void => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
  };

  return (
    <TouchableOpacity style={styles.sheet} activeOpacity={1}>
      <Text style={styles.title}>Pilih tanggal</Text>

      <View style={styles.monthRow}>
        <TouchableOpacity
          style={[styles.navButton, previousDisabled ? styles.navDisabled : null]}
          disabled={previousDisabled}
          onPress={() => shift(-1)}
          activeOpacity={0.7}>
          <Text style={styles.navLabel}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.monthLabel}>{`${MONTHS_LONG[month.getMonth()]} ${month.getFullYear()}`}</Text>
        <TouchableOpacity
          style={[styles.navButton, nextDisabled ? styles.navDisabled : null]}
          disabled={nextDisabled}
          onPress={() => shift(1)}
          activeOpacity={0.7}>
          <Text style={styles.navLabel}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((day) => (
          <Text key={day} style={styles.weekday}>
            {day}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((day, index) => {
          if (!day) return <View key={`blank-${index}`} style={styles.cell} />;
          const iso = toIsoDate(day);
          const disabled = (minIso !== '' && iso < minIso) || (maxIso !== '' && iso > maxIso);
          const active = iso === selectedIso;
          const isToday = iso === todayIso;
          return (
            <TouchableOpacity
              key={iso}
              style={[styles.cell, active ? styles.cellActive : null]}
              disabled={disabled}
              activeOpacity={0.7}
              onPress={() => onSelect(iso)}>
              <Text
                style={[
                  styles.cellLabel,
                  active ? styles.cellLabelActive : null,
                  disabled ? styles.cellLabelDisabled : null,
                  !active && isToday ? styles.cellLabelToday : null,
                ]}>
                {day.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.action} onPress={onCancel} activeOpacity={0.8}>
          <Text style={styles.actionLabel}>Batal</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 26, 27, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 8,
  },
  title: { fontFamily: Fonts.headlineMedium, fontSize: 16, color: Colors.onSurface },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 13, color: Colors.onSurface },
  navButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navDisabled: { opacity: 0.35 },
  navLabel: { fontFamily: Fonts.bodyBold, fontSize: 18, color: Colors.primary },
  weekRow: { flexDirection: 'row' },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.outline,
    paddingVertical: 4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  cellActive: { backgroundColor: Colors.primary, borderRadius: Radius.full },
  cellLabel: { fontFamily: Fonts.body, fontSize: 13, color: Colors.onSurface },
  cellLabelActive: { fontFamily: Fonts.bodySemiBold, color: Colors.onPrimary },
  cellLabelDisabled: { color: Colors.outlineVariant },
  cellLabelToday: { color: Colors.primary, fontFamily: Fonts.bodySemiBold },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  action: { paddingHorizontal: 14, paddingVertical: 10 },
  actionLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 13, color: Colors.onSurfaceVariant },
});
