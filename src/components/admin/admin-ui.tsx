/**
 * Komponen bersama panel admin (mobile).
 *
 * Header, state box, dan kartu statistik dipakai ulang dari Seller Center
 * supaya gaya konsisten; di sini hanya yang khusus admin: gate role,
 * search bar, kartu baris dengan aksi edit/hapus, dan modal form.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Link } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { SellerHeader } from '@/components/seller/seller-ui';
import {
  Colors,
  Fonts,
  MarginMobile,
  Radius,
  ShadowSoft,
  Spacing,
} from '@/constants/theme';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

/* ──────────────────────────── Access gate ──────────────────────────── */

/**
 * Layar admin hanya untuk akun yang punya baris di tabel ADMIN
 * (`roles` berisi `admin` dari `/auth/me`). Backend tetap memvalidasi
 * lewat `@Roles('admin')`; gate ini hanya untuk UX.
 */
export function AdminAccessGate({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const { user } = useAuth();

  if (user?.roles.includes('admin')) {
    return <>{children}</>;
  }

  return (
    <View style={styles.screen}>
      <SellerHeader title={title} />
      <View style={styles.stateBox}>
        <MaterialIcons
          name={user ? 'admin-panel-settings' : 'lock-outline'}
          size={48}
          color={Colors.outlineVariant}
        />
        <Text style={styles.stateTitle}>
          {user ? 'Khusus admin' : 'Masuk dulu ya'}
        </Text>
        <Text style={styles.stateText}>
          {user
            ? 'Akun kamu tidak memiliki akses ke panel admin Flowera.'
            : 'Panel admin hanya bisa diakses setelah masuk dengan akun admin.'}
        </Text>
        {user ? null : (
          <Link href="/login" asChild>
            <TouchableOpacity style={styles.primaryButton} activeOpacity={0.85}>
              <MaterialIcons name="login" size={18} color={Colors.onPrimary} />
              <Text style={styles.primaryButtonLabel}>Masuk</Text>
            </TouchableOpacity>
          </Link>
        )}
      </View>
    </View>
  );
}

/* ──────────────────────────── Search bar ──────────────────────────── */

export function AdminSearchBar({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}): React.JSX.Element {
  return (
    <View style={styles.search}>
      <MaterialIcons name="search" size={20} color={Colors.outline} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={Colors.outline}
        style={styles.searchInput}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      {value ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Hapus pencarian"
          hitSlop={8}
          onPress={() => onChangeText('')}>
          <MaterialIcons name="close" size={18} color={Colors.outline} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

/* ──────────────────────────── Tombol tambah header ──────────────────────────── */

export function AdminAddButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <TouchableOpacity
      style={styles.addButton}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}>
      <MaterialIcons name="add" size={22} color={Colors.onPrimary} />
    </TouchableOpacity>
  );
}

/* ──────────────────────────── Kartu baris ──────────────────────────── */

export function AdminRowCard({
  icon,
  title,
  subtitle,
  meta,
  badges,
  onEdit,
  onDelete,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  meta?: string;
  badges?: { label: string; background: string; foreground: string }[];
  onEdit?: () => void;
  onDelete?: () => void;
}): React.JSX.Element {
  return (
    <View style={styles.card}>
      <View style={styles.cardIcon}>
        <MaterialIcons name={icon} size={20} color={Colors.primary} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.cardSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {meta ? (
          <Text style={styles.cardMeta} numberOfLines={2}>
            {meta}
          </Text>
        ) : null}
        {badges && badges.length > 0 ? (
          <View style={styles.badgeRow}>
            {badges.map((b) => (
              <View
                key={b.label}
                style={[styles.badge, { backgroundColor: b.background }]}>
                <Text style={[styles.badgeText, { color: b.foreground }]}>
                  {b.label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View style={styles.cardActions}>
        {onEdit ? (
          <TouchableOpacity
            style={styles.actionButton}
            accessibilityRole="button"
            accessibilityLabel={`Ubah ${title}`}
            onPress={onEdit}>
            <MaterialIcons name="edit" size={18} color={Colors.onSurface} />
          </TouchableOpacity>
        ) : null}
        {onDelete ? (
          <TouchableOpacity
            style={[styles.actionButton, styles.actionDanger]}
            accessibilityRole="button"
            accessibilityLabel={`Hapus ${title}`}
            onPress={onDelete}>
            <MaterialIcons
              name="delete-outline"
              size={18}
              color={Colors.error}
            />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

/* ──────────────────────────── Modal form ──────────────────────────── */

export function AdminFormModal({
  visible,
  title,
  saving,
  error,
  submitLabel = 'Simpan',
  onClose,
  onSubmit,
  children,
}: {
  visible: boolean;
  title: string;
  saving: boolean;
  error?: string | null;
  submitLabel?: string;
  onClose: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}): React.JSX.Element {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={saving ? undefined : onClose}>
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={styles.backdrop}
          onPress={saving ? undefined : onClose}
          accessibilityLabel="Tutup"
        />
        <View
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + Spacing.three },
          ]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <TouchableOpacity
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              disabled={saving}
              onPress={onClose}>
              <MaterialIcons
                name="close"
                size={22}
                color={Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          </View>
          <ScrollView
            contentContainerStyle={styles.sheetBody}
            keyboardShouldPersistTaps="handled">
            {children}
            {error ? <Text style={styles.formError}>{error}</Text> : null}
          </ScrollView>
          <TouchableOpacity
            style={[styles.submitButton, saving && styles.submitBusy]}
            activeOpacity={0.85}
            disabled={saving}
            onPress={onSubmit}>
            {saving ? (
              <ActivityIndicator color={Colors.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonLabel}>{submitLabel}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ──────────────────────────── Chip pilihan ──────────────────────────── */

export function AdminChips<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T | null;
  onChange: (key: T) => void;
}): React.JSX.Element {
  return (
    <View style={styles.chipWrap}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <TouchableOpacity
            key={String(opt.key)}
            style={[styles.chip, active && styles.chipActive]}
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.key)}>
            <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export const adminStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  toolbar: {
    paddingHorizontal: MarginMobile,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
  },
  list: {
    paddingHorizontal: MarginMobile,
    paddingBottom: Spacing.seven,
    gap: Spacing.two,
    flexGrow: 1,
  },
  countText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurface,
    marginTop: Spacing.two,
  },
});

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  stateBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: MarginMobile,
    gap: Spacing.two,
  },
  stateTitle: {
    fontFamily: Fonts.headlineMedium,
    fontSize: 20,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  primaryButtonLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    color: Colors.onPrimary,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    color: Colors.onSurface,
    paddingVertical: Spacing.two,
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
    ...ShadowSoft,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainer,
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    color: Colors.onSurface,
  },
  cardSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  cardMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  badge: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.two,
    paddingVertical: 3,
  },
  badgeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 10,
  },
  cardActions: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  actionDanger: {
    borderColor: Colors.errorContainer,
    backgroundColor: Colors.errorContainer,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    backgroundColor: Colors.background,
    paddingTop: Spacing.three,
    paddingHorizontal: MarginMobile,
    gap: Spacing.three,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: Fonts.headline,
    fontSize: 20,
    color: Colors.onSurface,
  },
  sheetBody: {
    gap: Spacing.three,
    paddingBottom: Spacing.two,
  },
  formError: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.error,
    backgroundColor: Colors.errorContainer,
    borderRadius: Radius.sm,
    padding: Spacing.two,
  },
  submitButton: {
    minHeight: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  submitBusy: {
    opacity: 0.7,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
  },
  chip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  chipLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  chipLabelActive: {
    color: Colors.onPrimary,
  },
});
