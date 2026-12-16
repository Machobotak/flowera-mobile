/**
 * Admin › Kategori — gabungan halaman `categories` dan `sub-categories`
 * di web, dipisah dengan tab. Sub-kategori selalu menunjuk ke satu
 * kategori induk.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  AdminAccessGate,
  AdminAddButton,
  AdminChips,
  AdminFormModal,
  AdminRowCard,
  AdminSearchBar,
  adminStyles,
} from '@/components/admin/admin-ui';
import LabeledInput from '@/components/profile/labeled-input';
import { SellerHeader, SellerState } from '@/components/seller/seller-ui';
import { Colors, Fonts, Radius, Spacing } from '@/constants/theme';
import {
  deleteAdminCategory,
  deleteAdminSubCategory,
  fetchAdminCategories,
  fetchAdminSubCategories,
  saveAdminCategory,
  saveAdminSubCategory,
} from '@/data/admin/admin-api';
import { useAdminResource } from '@/data/admin/use-admin-resource';
import { logApiError, toUserMessage } from '@/data/api/errors';

type Tab = 'category' | 'sub';

interface Row {
  id: number;
  title: string;
  categoryId: number | null;
  categoryTitle: string | null;
}

export default function AdminCategoriesScreen(): React.JSX.Element {
  return (
    <AdminAccessGate title="Kategori">
      <CategoriesContent />
    </AdminAccessGate>
  );
}

function CategoriesContent(): React.JSX.Element {
  const fetchBoth = useCallback(async () => {
    const [categories, subCategories] = await Promise.all([
      fetchAdminCategories(),
      fetchAdminSubCategories(),
    ]);
    return { categories, subCategories };
  }, []);
  const { data, loading, refreshing, error, reload } = useAdminResource(
    'admin categories',
    fetchBoth,
  );

  const [tab, setTab] = useState<Tab>('category');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Row | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categories = useMemo(() => data?.categories ?? [], [data]);

  const rows = useMemo<Row[]>(() => {
    const source: Row[] =
      tab === 'category'
        ? categories.map((c) => ({
            id: c.id,
            title: c.title,
            categoryId: null,
            categoryTitle: null,
          }))
        : (data?.subCategories ?? []);
    const q = query.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.categoryTitle?.toLowerCase().includes(q) ?? false),
    );
  }, [tab, categories, data, query]);

  const subCountByCategory = useMemo(() => {
    const counts = new Map<number, number>();
    for (const s of data?.subCategories ?? []) {
      if (s.categoryId !== null) {
        counts.set(s.categoryId, (counts.get(s.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [data]);

  const isSub = tab === 'sub';
  const noun = isSub ? 'Sub-kategori' : 'Kategori';

  const openCreate = (): void => {
    if (isSub && categories.length === 0) {
      Alert.alert(
        'Belum ada kategori',
        'Buat kategori induk terlebih dahulu sebelum menambah sub-kategori.',
      );
      return;
    }
    setEditing(null);
    setTitle('');
    setParentId(isSub ? (categories[0]?.id ?? null) : null);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (row: Row): void => {
    setEditing(row);
    setTitle(row.title);
    setParentId(row.categoryId);
    setFormError(null);
    setFormOpen(true);
  };

  const submit = async (): Promise<void> => {
    if (!title.trim()) {
      setFormError(`Nama ${noun.toLowerCase()} wajib diisi.`);
      return;
    }
    if (isSub && parentId === null) {
      setFormError('Pilih kategori induk.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (isSub) {
        await saveAdminSubCategory(title, parentId as number, editing?.id);
      } else {
        await saveAdminCategory(title, editing?.id);
      }
      setFormOpen(false);
      await reload();
    } catch (err) {
      logApiError(`admin save ${tab}`, err);
      setFormError(
        toUserMessage(err, `Gagal menyimpan ${noun.toLowerCase()}.`),
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (row: Row): void => {
    const subCount = isSub ? 0 : (subCountByCategory.get(row.id) ?? 0);
    Alert.alert(
      `Hapus ${noun.toLowerCase()}?`,
      subCount > 0
        ? `"${row.title}" masih memiliki ${subCount} sub-kategori. Lanjutkan?`
        : `"${row.title}" akan dihapus.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              if (isSub) await deleteAdminSubCategory(row.id);
              else await deleteAdminCategory(row.id);
              await reload();
            } catch (err) {
              logApiError(`admin delete ${tab}`, err);
              Alert.alert(
                'Gagal menghapus',
                toUserMessage(err, `${noun} tidak dapat dihapus.`),
              );
            }
          },
        },
      ],
    );
  };

  return (
    <View style={adminStyles.screen}>
      <SellerHeader
        title="Kategori"
        subtitle="Kategori & sub-kategori produk"
        action={
          <AdminAddButton label={`Tambah ${noun}`} onPress={openCreate} />
        }
      />
      <View style={adminStyles.toolbar}>
        <View style={styles.tabs}>
          {(
            [
              { key: 'category', label: 'Kategori', count: categories.length },
              {
                key: 'sub',
                label: 'Sub-kategori',
                count: data?.subCategories.length ?? 0,
              },
            ] as const
          ).map((t) => {
            const active = t.key === tab;
            return (
              <Pressable
                key={t.key}
                style={[styles.tab, active && styles.tabActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setTab(t.key);
                  setQuery('');
                }}>
                <Text
                  style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {t.label} ({t.count})
                </Text>
              </Pressable>
            );
          })}
        </View>
        <AdminSearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={`Cari ${noun.toLowerCase()}...`}
        />
      </View>

      <FlatList
        data={rows}
        keyExtractor={(item) => `${tab}-${item.id}`}
        contentContainerStyle={adminStyles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reload('refresh')}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <SellerState loading message="Memuat kategori..." />
          ) : error ? (
            <SellerState
              icon="error-outline"
              title="Gagal memuat"
              message={error}
              actionLabel="Coba Lagi"
              onAction={() => void reload()}
            />
          ) : (
            <SellerState
              icon="category"
              title={
                query ? 'Tidak ditemukan' : `Belum ada ${noun.toLowerCase()}`
              }
            />
          )
        }
        renderItem={({ item }) => (
          <AdminRowCard
            icon={isSub ? 'label-outline' : 'category'}
            title={item.title}
            subtitle={
              isSub
                ? `Induk: ${item.categoryTitle ?? '-'}`
                : `${subCountByCategory.get(item.id) ?? 0} sub-kategori`
            }
            onEdit={() => openEdit(item)}
            onDelete={() => confirmDelete(item)}
          />
        )}
      />

      <AdminFormModal
        visible={formOpen}
        title={`${editing ? 'Ubah' : 'Tambah'} ${noun}`}
        saving={saving}
        error={formError}
        onClose={() => setFormOpen(false)}
        onSubmit={() => void submit()}>
        <LabeledInput
          label={`Nama ${noun}`}
          required
          value={title}
          onChangeText={setTitle}
          placeholder={isSub ? 'mis. Buket Mawar' : 'mis. Buket'}
          maxLength={150}
          autoCapitalize="words"
        />
        {isSub ? (
          <View style={adminStyles.field}>
            <Text style={adminStyles.fieldLabel}>Kategori Induk *</Text>
            <AdminChips
              options={categories.map((c) => ({ key: c.id, label: c.title }))}
              value={parentId}
              onChange={setParentId}
            />
          </View>
        ) : null}
      </AdminFormModal>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceContainer,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Radius.sm,
  },
  tabActive: {
    backgroundColor: Colors.surfaceContainerLowest,
  },
  tabLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
  },
  tabLabelActive: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.primary,
  },
});
