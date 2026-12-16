/**
 * Admin › Pengguna — padanan `(admin)/admin/(dashboard)/users` di web:
 * daftar + cari, tambah, ubah (password opsional), hapus (soft delete).
 */

import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';

import {
  AdminAccessGate,
  AdminAddButton,
  AdminFormModal,
  AdminRowCard,
  AdminSearchBar,
  adminStyles,
} from '@/components/admin/admin-ui';
import LabeledInput from '@/components/profile/labeled-input';
import { SellerHeader, SellerState } from '@/components/seller/seller-ui';
import { useAuth } from '@/auth/auth-context';
import { Colors } from '@/constants/theme';
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminUsers,
  updateAdminUser,
  validateAccountInput,
  type AdminUser,
  type AdminUserInput,
} from '@/data/admin/admin-api';
import { useAdminResource } from '@/data/admin/use-admin-resource';
import { logApiError, toUserMessage } from '@/data/api/errors';
import { formatDate } from '@/utils/format';

const EMPTY_FORM: AdminUserInput = {
  name: '',
  email: '',
  phoneNumber: '',
  password: '',
};

export default function AdminUsersScreen(): React.JSX.Element {
  return (
    <AdminAccessGate title="Pengguna">
      <UsersContent />
    </AdminAccessGate>
  );
}

function UsersContent(): React.JSX.Element {
  const { user: me } = useAuth();
  const { data, loading, refreshing, error, reload } = useAdminResource(
    'admin users',
    fetchAdminUsers,
  );
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdminUserInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const users = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data ?? [];
    if (!q) return list;
    return list.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phoneNumber.includes(q),
    );
  }, [data, query]);

  const openCreate = (): void => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (target: AdminUser): void => {
    setEditing(target);
    setForm({
      name: target.name,
      email: target.email,
      phoneNumber: target.phoneNumber,
      password: '',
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
    setSaving(true);
    setFormError(null);
    try {
      if (editing) await updateAdminUser(editing.id, form);
      else await createAdminUser(form);
      setFormOpen(false);
      await reload();
    } catch (err) {
      logApiError('admin save user', err);
      setFormError(toUserMessage(err, 'Gagal menyimpan pengguna.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (target: AdminUser): void => {
    Alert.alert(
      'Hapus pengguna?',
      `Akun ${target.name} (${target.email}) akan dinonaktifkan.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAdminUser(target.id);
              await reload();
            } catch (err) {
              logApiError('admin delete user', err);
              Alert.alert(
                'Gagal menghapus',
                toUserMessage(err, 'Pengguna tidak dapat dihapus.'),
              );
            }
          },
        },
      ],
    );
  };

  const set = (key: keyof AdminUserInput) => (text: string) =>
    setForm((prev) => ({ ...prev, [key]: text }));

  return (
    <View style={adminStyles.screen}>
      <SellerHeader
        title="Pengguna"
        subtitle="Kelola akun pengguna Flowera"
        action={<AdminAddButton label="Tambah pengguna" onPress={openCreate} />}
      />
      <View style={adminStyles.toolbar}>
        <AdminSearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama, email, atau telepon..."
        />
        {data ? (
          <Text style={adminStyles.countText}>
            {users.length} dari {data.length} pengguna
          </Text>
        ) : null}
      </View>

      <FlatList
        data={users}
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
            <SellerState loading message="Memuat pengguna..." />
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
              icon="person-search"
              title={query ? 'Tidak ditemukan' : 'Belum ada pengguna'}
              message={query ? 'Coba kata kunci lain.' : undefined}
            />
          )
        }
        renderItem={({ item }) => {
          const badges = [];
          if (item.isAdmin) {
            badges.push({
              label: 'Admin',
              background: Colors.tertiaryContainer,
              foreground: Colors.onSurface,
            });
          }
          if (item.isSeller) {
            badges.push({
              label: item.storeName ? `Penjual · ${item.storeName}` : 'Penjual',
              background: Colors.secondaryContainer,
              foreground: Colors.secondary,
            });
          }
          const isMe = item.id === me?.id;
          return (
            <AdminRowCard
              icon="person"
              title={isMe ? `${item.name} (kamu)` : item.name}
              subtitle={item.email}
              meta={[
                item.phoneNumber || null,
                item.createdAt
                  ? `Bergabung ${formatDate(item.createdAt)}`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              badges={badges}
              onEdit={() => openEdit(item)}
              // Admin tidak boleh menghapus akunnya sendiri dari sini.
              onDelete={isMe ? undefined : () => confirmDelete(item)}
            />
          );
        }}
      />

      <AdminFormModal
        visible={formOpen}
        title={editing ? 'Ubah Pengguna' : 'Tambah Pengguna'}
        saving={saving}
        error={formError}
        onClose={() => setFormOpen(false)}
        onSubmit={() => void submit()}>
        <LabeledInput
          label="Nama"
          required
          value={form.name}
          onChangeText={set('name')}
          placeholder="Nama lengkap"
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
      </AdminFormModal>
    </View>
  );
}
