/**
 * Dashboard admin — padanan `(admin)/admin/(dashboard)/page.tsx` di web:
 * total pengguna, penjual, pesanan, dan pendapatan layanan
 * (pesanan settlement × biaya layanan), plus menu ke tiap modul.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router, type Href } from 'expo-router';
import React from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { AdminAccessGate, adminStyles } from '@/components/admin/admin-ui';
import {
  formatShortRupiah,
  SellerHeader,
  SellerStatCard,
  SellerState,
} from '@/components/seller/seller-ui';
import {
  Colors,
  Fonts,
  MarginMobile,
  Radius,
  ShadowSoft,
  Spacing,
} from '@/constants/theme';
import { fetchAdminStats } from '@/data/admin/admin-api';
import { useAdminResource } from '@/data/admin/use-admin-resource';

const MENU: {
  key: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  desc: string;
  href: Href;
}[] = [
  {
    key: 'users',
    icon: 'group',
    title: 'Pengguna',
    desc: 'Kelola akun pembeli Flowera.',
    href: '/admin/users',
  },
  {
    key: 'sellers',
    icon: 'storefront',
    title: 'Penjual',
    desc: 'Kelola akun penjual & toko.',
    href: '/admin/sellers',
  },
  {
    key: 'orders',
    icon: 'receipt-long',
    title: 'Pesanan',
    desc: 'Pantau seluruh transaksi.',
    href: '/admin/orders',
  },
  {
    key: 'categories',
    icon: 'category',
    title: 'Kategori',
    desc: 'Kategori & sub-kategori produk.',
    href: '/admin/categories',
  },
];

export default function AdminDashboardScreen(): React.JSX.Element {
  return (
    <AdminAccessGate title="Panel Admin">
      <Dashboard />
    </AdminAccessGate>
  );
}

function Dashboard(): React.JSX.Element {
  const { data, loading, refreshing, error, reload } = useAdminResource(
    'admin stats',
    fetchAdminStats,
  );

  return (
    <View style={adminStyles.screen}>
      <SellerHeader title="Panel Admin" subtitle="Ringkasan platform Flowera" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void reload('refresh')}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }>
        {loading && !data ? (
          <SellerState loading message="Memuat ringkasan..." />
        ) : error && !data ? (
          <SellerState
            icon="error-outline"
            title="Gagal memuat"
            message={error}
            actionLabel="Coba Lagi"
            onAction={() => void reload()}
          />
        ) : data ? (
          <View style={styles.statGrid}>
            <SellerStatCard
              icon="group"
              label="Total Pengguna"
              value={String(data.users)}
              tone={Colors.primary}
            />
            <SellerStatCard
              icon="storefront"
              label="Total Penjual"
              value={String(data.sellers)}
              tone={Colors.secondary}
            />
            <SellerStatCard
              icon="receipt-long"
              label="Total Pesanan"
              value={String(data.orders)}
              tone={Colors.tertiary}
            />
            <SellerStatCard
              icon="payments"
              label={`Pendapatan Layanan · ${data.settledOrders} lunas`}
              value={formatShortRupiah(data.serviceRevenue)}
              tone={Colors.onPrimaryContainer}
            />
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Kelola</Text>
        <View style={styles.menu}>
          {MENU.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={styles.menuItem}
              activeOpacity={0.85}
              accessibilityRole="button"
              onPress={() => router.push(item.href)}>
              <View style={styles.menuIcon}>
                <MaterialIcons
                  name={item.icon}
                  size={22}
                  color={Colors.onPrimary}
                />
              </View>
              <View style={styles.menuInfo}>
                <Text style={styles.menuTitle}>{item.title}</Text>
                <Text style={styles.menuDesc}>{item.desc}</Text>
              </View>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={Colors.onSurfaceVariant}
              />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: MarginMobile,
    paddingBottom: Spacing.seven,
    gap: Spacing.three,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  sectionTitle: {
    fontFamily: Fonts.headlineMedium,
    fontSize: 18,
    color: Colors.onSurface,
    marginTop: Spacing.two,
  },
  menu: {
    gap: Spacing.two,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
    ...ShadowSoft,
  },
  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  menuInfo: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  menuDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
});
