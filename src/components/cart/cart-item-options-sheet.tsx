/**
 * Bottom sheet "Ubah Pilihan" — mengganti varian/add-on satu item keranjang
 * dari layar keranjang maupun checkout. Daftar varian & add-on diambil dari
 * detail produk (`GET /user/product/detail/:id`), lalu disimpan lewat
 * `updateOptions` di cart context.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import { useCart } from '@/data/cart/cart-context';
import type { CartItem } from '@/data/cart/types';
import type { ProductDetail } from '@/data/product/product-detail-api';
import { useProductDetail } from '@/hooks/use-product-detail';
import { formatRupiah } from '@/utils/format';

interface CartItemOptionsSheetProps {
  /** Item yang sedang diubah; `null` = sheet tertutup. */
  item: CartItem | null;
  onClose(): void;
}

export function CartItemOptionsSheet({
  item,
  onClose,
}: CartItemOptionsSheetProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { product, isLoading, error, retry } = useProductDetail(
    item?.productId ?? null,
  );

  return (
    <Modal
      visible={item !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + Spacing.four },
          ]}
          onPress={() => {}}>
          <View style={styles.header}>
            <View style={styles.headerBody}>
              <Text style={styles.title}>Ubah Pilihan</Text>
              {item ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {item.productName}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Tutup">
              <MaterialIcons name="close" size={22} color={Colors.onSurface} />
            </TouchableOpacity>
          </View>

          {!item ? null : isLoading ? (
            <View style={styles.state}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.stateText}>Memuat pilihan produk…</Text>
            </View>
          ) : error || !product ? (
            <View style={styles.state}>
              <Text style={styles.stateText}>
                {error ?? 'Produk tidak ditemukan.'}
              </Text>
              <TouchableOpacity style={styles.retryButton} onPress={retry}>
                <Text style={styles.retryLabel}>Coba Lagi</Text>
              </TouchableOpacity>
            </View>
          ) : (
            // `key` → state pilihan di-reset tiap item/produk berganti.
            <OptionsForm
              key={`${item.key}-${product.id}`}
              item={item}
              product={product}
              onDone={onClose}
            />
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OptionsForm({
  item,
  product,
  onDone,
}: {
  item: CartItem;
  product: ProductDetail;
  onDone(): void;
}): React.JSX.Element {
  const { updateOptions } = useCart();
  const [variantId, setVariantId] = useState<number | null>(() =>
    product.variants.some((variant) => variant.id === item.variantId)
      ? item.variantId
      : (product.variants[0]?.id ?? null),
  );
  const [addonIds, setAddonIds] = useState<number[]>(() =>
    item.addons
      .map((addon) => addon.id)
      .filter((id) => product.addons.some((addon) => addon.id === id)),
  );
  const [saving, setSaving] = useState(false);

  const variant =
    product.variants.find((entry) => entry.id === variantId) ?? null;
  const basePrice = variant?.price ?? product.price;
  const addonsTotal = product.addons
    .filter((addon) => addonIds.includes(addon.id))
    .reduce((sum, addon) => sum + addon.price, 0);
  const lineTotal = (basePrice + addonsTotal) * item.quantity;

  const hasOptions = product.variants.length > 0 || product.addons.length > 0;

  const toggleAddon = (id: number): void => {
    setAddonIds((previous) =>
      previous.includes(id)
        ? previous.filter((entry) => entry !== id)
        : [...previous, id],
    );
  };

  const handleSave = async (): Promise<void> => {
    if (saving) return;
    setSaving(true);
    try {
      await updateOptions(item.key, { variantId, addonIds });
      onDone();
    } catch (cause) {
      Alert.alert(
        'Gagal Menyimpan',
        cause instanceof Error ? cause.message : 'Coba lagi beberapa saat.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (!hasOptions) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>
          Produk ini tidak punya varian atau add-on.
        </Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView contentContainerStyle={styles.list}>
        {product.variants.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Varian</Text>
            {product.variants.map((entry) => {
              const selected = entry.id === variantId;
              return (
                <TouchableOpacity
                  key={entry.id}
                  activeOpacity={0.8}
                  disabled={saving}
                  onPress={() => setVariantId(entry.id)}
                  style={[styles.option, selected && styles.optionActive]}>
                  <OptionImage uri={entry.image} />
                  <View style={styles.optionBody}>
                    <Text style={styles.optionTitle} numberOfLines={1}>
                      {entry.title}
                    </Text>
                    {entry.subTitle ? (
                      <Text style={styles.optionMeta} numberOfLines={1}>
                        {entry.subTitle}
                      </Text>
                    ) : null}
                    <Text style={styles.optionPrice}>
                      {formatRupiah(entry.price)}
                    </Text>
                  </View>
                  <MaterialIcons
                    name={
                      selected ? 'radio-button-checked' : 'radio-button-unchecked'
                    }
                    size={20}
                    color={selected ? Colors.primary : Colors.outline}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        {product.addons.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tambahan (Add-on)</Text>
            {product.addons.map((entry) => {
              const selected = addonIds.includes(entry.id);
              return (
                <TouchableOpacity
                  key={entry.id}
                  activeOpacity={0.8}
                  disabled={saving}
                  onPress={() => toggleAddon(entry.id)}
                  style={[styles.option, selected && styles.optionActive]}>
                  <OptionImage uri={entry.image} />
                  <View style={styles.optionBody}>
                    <Text style={styles.optionTitle} numberOfLines={1}>
                      {entry.title}
                    </Text>
                    <Text style={styles.optionPrice}>
                      +{formatRupiah(entry.price)}
                    </Text>
                  </View>
                  <MaterialIcons
                    name={selected ? 'check-box' : 'check-box-outline-blank'}
                    size={20}
                    color={selected ? Colors.primary : Colors.outline}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        <View>
          <Text style={styles.footerLabel}>Total ({item.quantity} item)</Text>
          <Text style={styles.footerTotal}>{formatRupiah(lineTotal)}</Text>
        </View>
        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          activeOpacity={0.8}
          disabled={saving}
          onPress={() => void handleSave()}>
          {saving ? (
            <ActivityIndicator size="small" color={Colors.onPrimary} />
          ) : (
            <Text style={styles.saveLabel}>Simpan</Text>
          )}
        </TouchableOpacity>
      </View>
    </>
  );
}

/** Tautan kecil "Ubah varian/add-on" untuk baris item keranjang/checkout. */
export function EditOptionsButton({
  onPress,
  disabled,
}: {
  onPress(): void;
  disabled?: boolean;
}): React.JSX.Element {
  return (
    <TouchableOpacity
      style={[styles.editButton, disabled && styles.saveButtonDisabled]}
      activeOpacity={0.7}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Ubah varian atau add-on">
      <MaterialIcons name="edit" size={13} color={Colors.primary} />
      <Text style={styles.editLabel}>Ubah varian/add-on</Text>
    </TouchableOpacity>
  );
}

function OptionImage({ uri }: { uri: string | null }): React.JSX.Element {
  return uri ? (
    <Image source={{ uri }} style={styles.optionImage} contentFit="cover" />
  ) : (
    <View style={[styles.optionImage, styles.optionImagePlaceholder]}>
      <MaterialIcons name="inventory-2" size={18} color={Colors.outline} />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 26, 27, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '80%',
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  headerBody: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  state: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  stateText: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
  },
  retryButton: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  retryLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  list: {
    gap: Spacing.four,
    paddingVertical: Spacing.two,
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    padding: Spacing.two,
  },
  optionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceContainerLow,
  },
  optionImage: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
  },
  optionImagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainer,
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
  optionMeta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  optionPrice: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.outlineVariant,
  },
  footerLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  footerTotal: {
    fontFamily: Fonts.bodyBold,
    fontSize: 16,
    color: Colors.primary,
  },
  saveButton: {
    minWidth: 120,
    alignItems: 'center',
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: Spacing.half,
    paddingVertical: 2,
  },
  editLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.primary,
  },
  saveLabel: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onPrimary,
  },
});
