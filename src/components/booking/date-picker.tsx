import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Colors, Fonts, Radius } from '@/constants/theme';
import { parseIsoDate, toIsoDate } from '@/utils/iso-date';

/** Tanggal awal saat pengguna belum pernah memilih apa pun. */
const FALLBACK_DATE = new Date(2000, 0, 1);

export interface DatePickerSheetProps {
  visible: boolean;
  /** Tanggal terpilih, format `YYYY-MM-DD`. */
  value?: string | null;
  minimumDate?: Date;
  maximumDate?: Date;
  onCancel: () => void;
  onSelect: (isoDate: string) => void;
}

/**
 * Pemilih tanggal untuk Android dan iOS.
 *
 * Android memakai dialog Material 3 yang terbuka saat komponen di-mount dan
 * menutup sendiri lewat `onDismiss`, sedangkan iOS selalu inline sehingga
 * dibungkus bottom sheet dengan tombol konfirmasi.
 */
export function DatePickerSheet(props: DatePickerSheetProps): React.JSX.Element | null {
  if (Platform.OS === 'android') {
    return props.visible ? <AndroidDialog {...props} /> : null;
  }
  return <IosSheet {...props} />;
}

function AndroidDialog({
  value,
  minimumDate,
  maximumDate,
  onCancel,
  onSelect,
}: DatePickerSheetProps): React.JSX.Element {
  return (
    <DateTimePicker
      value={parseIsoDate(value) ?? minimumDate ?? FALLBACK_DATE}
      mode="date"
      presentation="dialog"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      accentColor={Colors.primary}
      positiveButton={{ label: 'Pilih' }}
      negativeButton={{ label: 'Batal' }}
      onValueChange={(_event, date) => onSelect(toIsoDate(date))}
      onDismiss={onCancel}
    />
  );
}

function IosSheet({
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
        {/* Di-mount hanya saat terbuka supaya draft selalu mulai dari nilai terbaru. */}
        {visible ? (
          <IosSheetBody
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

function IosSheetBody({
  value,
  minimumDate,
  maximumDate,
  onCancel,
  onSelect,
}: Omit<DatePickerSheetProps, 'visible'>): React.JSX.Element {
  const [draft, setDraft] = useState<Date>(parseIsoDate(value) ?? minimumDate ?? FALLBACK_DATE);

  return (
    <TouchableOpacity style={styles.sheet} activeOpacity={1}>
      <Text style={styles.title}>Pilih tanggal</Text>
      <DateTimePicker
        value={draft}
        mode="date"
        display="inline"
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        accentColor={Colors.primary}
        style={styles.picker}
        onValueChange={(_event, date) => setDraft(date)}
      />
      <View style={styles.actions}>
        <TouchableOpacity style={styles.action} onPress={onCancel} activeOpacity={0.8}>
          <Text style={styles.actionLabel}>Batal</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.action}
          onPress={() => onSelect(toIsoDate(draft))}
          activeOpacity={0.8}>
          <Text style={[styles.actionLabel, styles.actionPrimary]}>Pilih</Text>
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
  picker: { alignSelf: 'stretch' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  action: { paddingHorizontal: 14, paddingVertical: 10 },
  actionLabel: { fontFamily: Fonts.bodySemiBold, fontSize: 13, color: Colors.onSurfaceVariant },
  actionPrimary: { color: Colors.primary },
});
