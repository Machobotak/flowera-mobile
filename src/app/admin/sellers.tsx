/**
 * Admin › Penjual — padanan `(admin)/admin/(dashboard)/sellers` di web:
 * daftar + cari, tambah akun penjual (+ toko opsional), ubah, hapus
 * (backend soft-delete toko, seller, dan user-nya sekaligus).
 */

import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';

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
import { Colors } from '@/constants/theme';
import {
  createAdminSeller,
  deleteAdminSeller,
  fetchAdminSellers,
  updateAdminSeller,
  validateAccountInput,
  type AdminSeller,
  type AdminSellerInput,
  type StoreType,
} from '@/data/admin/admin-api';
import { useAdminResource } from '@/data/admin/use-admin-resource';
import { logApiError, toUserMessage } from '@/data/api/errors';

const EMPTY_FORM: AdminSellerInput = {
  name: '',
  email: '',
  phoneNumber: '',
  password: '',
  storeName: '',
  storeAddress: '',
  storeType: 'TOKO',
  storeDescription: '',
};

const STORE_TYPES: { key: StoreType; label: string }[] = [
  { key: 'TOKO', label: 'Toko' },
  { key: 'MALL', label: 'Mall' },
];

export default function AdminSellersScreen(): React.JSX.Element {
  return (
    <AdminAccessGate title="Penjual">
      <SellersContent />
    </AdminAccessGate>
  );
}

function SellersContent(): React.JSX.Element {
  const { data, loading, refreshing, error, reload } = useAdminResource(
    'admin sellers',
    fetchAdminSellers,
  );
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminSeller | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdminSellerInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const sellers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data ?? [];
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.store?.name.toLowerCase().includes(q) ?? false),
    );
  }, [data, query]);

  const openCreate = (): void => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (target: AdminSeller): void => {
    setEditing(target);
    setForm({
      name: target.name,
      email: target.email,
      phoneNumber: target.phoneNumber,
      password: '',
      storeName: target.store?.name ?? '',
      storeAddress: target.store?.address ?? '',
      storeType: target.store?.type ?? 'TOKO',
      storeDescription: target.store?.description ?? '',
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submit = async (): Promise<void> => {
    const invalid = validateAccountInput(form, editing !== null);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    if (editing?.store && !form.storeName.trim()) {
      setFormError('Nama toko tidak boleh dikosongkan.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) await updateAdminSeller(editing.id, form);
      else await createAdminSeller(form);
      setFormOpen(false);
      await reload();
    } catch (err) {
      logApiError('admin save seller', err);
      setFormError(toUserMessage(err, 'Gagal menyimpan penjual.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (target: AdminSeller): void => {
    Alert.alert(
      'Hapus penjual?',
      `Akun ${target.name}${
        target.store ? ` beserta toko "${target.store.name}"` : ''
      } akan dinonaktifkan.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAdminSeller(target.id);
              await reload();
            } catch (err) {
              logApiError('admin delete seller', err);
              Alert.alert(
                'Gagal menghapus',
                toUserMessage(err, 'Penjual tidak dapat dihapus.'),
              );
            }
          },
        },
      ],
    );
  };

  const set =
    (key: Exclude<keyof AdminSellerInput, 'storeType'>) => (text: string) =>
      setForm((prev) => ({ ...prev, [key]: text }));

  return (
    <View style={adminStyles.screen}>
      <SellerHeader
        title="Penjual"
        subtitle="Kelola akun penjual & toko"
        action={<AdminAddButton label="Tambah penjual" onPress={openCreate} />}
      />
      <View style={adminStyles.toolbar}>
        <AdminSearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Cari seller atau toko..."
        />
        {data ? (
          <Text style={adminStyles.countText}>
            {sellers.length} dari {data.length} penjual
          </Text>
        ) : null}
      </View>

      <FlatList
        data={sellers}
        keyExtractor={(item) => String(item.id)}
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
            <SellerState loading message="Memuat penjual..." />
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
              icon="storefront"
              title={query ? 'Tidak ditemukan' : 'Belum ada penjual'}
              message={query ? 'Coba kata kunci lain.' : undefined}
            />
          )
        }
        renderItem={({ item }) => (
          <AdminRowCard
            icon="storefront"
            title={item.store?.name || item.name}
            subtitle={item.store ? `${item.name} · ${item.email}` : item.email}
            meta={
              item.store
                ? [item.store.city, item.store.address]
                    .filter(Boolean)
                    .join(' · ')
                : 'Belum membuat toko'
            }
            badges={
              item.store
                ? [
                    {
                      label: item.store.type === 'MALL' ? 'Mall' : 'Toko',
                      background:
                        item.store.type === 'MALL'
                          ? Colors.tertiaryContainer
                          : Colors.secondaryContainer,
                      foreground:
                        item.store.type === 'MALL'
                          ? Colors.onSurface
                          : Colors.secondary,
                    },
                  ]
                : undefined
            }
            onEdit={() => openEdit(item)}
            onDelete={() => confirmDelete(item)}
          />
        )}
      />

      <AdminFormModal
        visible={formOpen}
        title={editing ? 'Ubah Penjual' : 'Tambah Penjual'}
        saving={saving}
        error={formError}
        onClose={() => setFormOpen(false)}
        onSubmit={() => void submit()}>
        <Text style={adminStyles.sectionTitle}>Akun</Text>
        <LabeledInput
          label="Nama"
          required
          value={form.name}
          onChangeText={set('name')}
          placeholder="Nama pemilik"
          autoCapitalize="words"
        />
        <LabeledInput
          label="Email"
          required
          value={form.email}
          onChangeText={set('email')}
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <LabeledInput
          label="No. Telepon"
          value={form.phoneNumber}
          onChangeText={set('phoneNumber')}
          placeholder="08xxxxxxxxxx"
          keyboardType="phone-pad"
        />
        <LabeledInput
          label={editing ? 'Password Baru (opsional)' : 'Password'}
          required={!editing}
          value={form.password}
          onChangeText={set('password')}
          placeholder={
            editing ? 'Kosongkan bila tidak diubah' : 'Minimal 6 karakter'
          }
          secureTextEntry
          autoCapitalize="none"
        />

        <Text style={adminStyles.sectionTitle}>
          Toko{editing?.store ? '' : ' (opsional)'}
        </Text>
        <LabeledInput
          label="Nama Toko"
          required={Boolean(editing?.store)}
          value={form.storeName}
          onChangeText={set('storeName')}
          placeholder="Nama toko"
          autoCapitalize="words"
        />
        <View style={adminStyles.field}>
          <Text style={adminStyles.fieldLabel}>Tipe Toko</Text>
          <AdminChips
            options={STORE_TYPES}
            value={form.storeType}
            onChange={(storeType) =>
              setForm((prev) => ({ ...prev, storeType }))
            }
          />
        </View>
        <LabeledInput
          label="Alamat Toko"
          value={form.storeAddress}
          onChangeText={set('storeAddress')}
          placeholder="Alamat lengkap"
          multiline
        />
        <LabeledInput
          label="Deskripsi"
          value={form.storeDescription}
          onChangeText={set('storeDescription')}
          placeholder="Deskripsi singkat toko"
          multiline
          maxLength={500}
        />
      </AdminFormModal>
    </View>
  );
}
