/**
 * Admin › Pesanan — padanan `(admin)/admin/(dashboard)/orders` di web.
 * Hanya baca (sama seperti web): cari no. pesanan / pembeli, filter status,
 * ketuk kartu untuk melihat item per toko.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  AdminAccessGate,
  AdminSearchBar,
  adminStyles,
} from '@/components/admin/admin-ui';
import { SellerHeader, SellerState } from '@/components/seller/seller-ui';
import {
  Colors,
  Fonts,
  MarginMobile,
  Radius,
  ShadowSoft,
  Spacing,
} from '@/constants/theme';
import {
  ADMIN_ORDER_FILTERS,
  fetchAdminOrders,
  type AdminOrder,
} from '@/data/admin/admin-api';
import { useAdminResource } from '@/data/admin/use-admin-resource';
import { getOrderStatusStyle } from '@/data/order/order-status';
import { formatDateTime, formatRupiah } from '@/utils/format';

const PAYMENT_LABEL: Record<string, string> = {
  settlement: 'Lunas',
  capture: 'Lunas',
  pending: 'Menunggu',
  expire: 'Kedaluwarsa',
  cancel: 'Dibatalkan',
  deny: 'Ditolak',
  failure: 'Gagal',
};

export default function AdminOrdersScreen(): React.JSX.Element {
  return (
    <AdminAccessGate title="Pesanan">
      <OrdersContent />
    </AdminAccessGate>
  );
}

function OrdersContent(): React.JSX.Element {
  const { data, loading, refreshing, error, reload } = useAdminResource(
    'admin orders',
    fetchAdminOrders,
  );
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('ALL');
  const [expanded, setExpanded] = useState<number | null>(null);

  const orders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((o) => {
      if (status !== 'ALL' && o.status !== status) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q)
      );
    });
  }, [data, query, status]);

  const settledCount = useMemo(
    () => (data ?? []).filter((o) => o.paymentStatus === 'settlement').length,
    [data],
  );

  return (
    <View style={adminStyles.screen}>
      <SellerHeader title="Pesanan" subtitle="Seluruh transaksi Flowera" />
      <View style={adminStyles.toolbar}>
        <AdminSearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Cari no. pesanan atau pembeli..."
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}>
        {ADMIN_ORDER_FILTERS.map((f) => {
          const active = f.key === status;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              activeOpacity={0.8}
              onPress={() => setStatus(f.key)}>
              <Text
                style={[
                  styles.filterLabel,
                  active && styles.filterLabelActive,
                ]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      {data ? (
        <Text style={[adminStyles.countText, styles.count]}>
          {orders.length} pesanan · {settledCount} lunas dari {data.length}
        </Text>
      ) : null}

      <FlatList
        data={orders}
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
            <SellerState loading message="Memuat pesanan..." />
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
              icon="receipt-long"
              title="Tidak ada pesanan"
              message={
                query || status !== 'ALL'
                  ? 'Coba ubah pencarian atau filter.'
                  : undefined
              }
            />
          )
        }
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            open={expanded === item.id}
            onToggle={() =>
              setExpanded((cur) => (cur === item.id ? null : item.id))
            }
          />
        )}
      />
    </View>
  );
}

function OrderCard({
  order,
  open,
  onToggle,
}: {
  order: AdminOrder;
  open: boolean;
  onToggle: () => void;
}): React.JSX.Element {
  const statusStyle = getOrderStatusStyle(order.status);
  const paid =
    order.paymentStatus === 'settlement' || order.paymentStatus === 'capture';
  const paymentLabel = order.paymentStatus
    ? (PAYMENT_LABEL[order.paymentStatus] ?? order.paymentStatus)
    : 'Belum ada';

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.9}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onToggle}>
      <View style={styles.cardTop}>
        <Text style={styles.orderNumber} numberOfLines={1}>
          {order.orderNumber}
        </Text>
        <View
          style={[styles.badge, { backgroundColor: statusStyle.background }]}>
          <Text style={[styles.badgeText, { color: statusStyle.foreground }]}>
            {statusStyle.label}
          </Text>
        </View>
      </View>
      <Text style={styles.buyer} numberOfLines={1}>
        {order.buyerName}
        {order.buyerEmail ? ` · ${order.buyerEmail}` : ''}
      </Text>
      <View style={styles.cardBottom}>
        <View style={styles.metaCol}>
          <Text style={styles.meta}>{formatDateTime(order.createdAt)}</Text>
          <Text style={styles.meta}>
            {order.items.length} item · Pembayaran:{' '}
            <Text style={paid ? styles.paid : styles.unpaid}>
              {paymentLabel}
            </Text>
          </Text>
        </View>
        <Text style={styles.total}>{formatRupiah(order.total)}</Text>
        <MaterialIcons
          name={open ? 'expand-less' : 'expand-more'}
          size={20}
          color={Colors.onSurfaceVariant}
        />
      </View>

      {open ? (
        <View style={styles.items}>
          {order.items.length === 0 ? (
            <Text style={styles.meta}>Tidak ada item.</Text>
          ) : (
            order.items.map((it) => (
              <View key={it.id} style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {it.productName}
                    {it.variantName ? ` (${it.variantName})` : ''}
                  </Text>
                  <Text style={styles.meta} numberOfLines={1}>
                    {it.storeName ?? 'Toko'} · ×{it.quantity} ·{' '}
                    {getOrderStatusStyle(it.status).label}
                  </Text>
                </View>
                <Text style={styles.itemPrice}>
                  {formatRupiah(it.subTotal)}
                </Text>
              </View>
            ))
          )}
          {order.paymentMethod ? (
            <Text style={styles.meta}>Metode: {order.paymentMethod}</Text>
          ) : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  filterScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  filterRow: {
    paddingHorizontal: MarginMobile,
    gap: Spacing.one,
    paddingBottom: Spacing.two,
  },
  filterChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
  },
  filterChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  filterLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  filterLabelActive: {
    color: Colors.onPrimary,
  },
  count: {
    paddingHorizontal: MarginMobile,
    paddingBottom: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surfaceContainerLowest,
    gap: Spacing.one,
    ...ShadowSoft,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  orderNumber: {
    flex: 1,
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurface,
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
  buyer: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  metaCol: {
    flex: 1,
    gap: 2,
  },
  meta: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
  },
  paid: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.secondary,
  },
  unpaid: {
    fontFamily: Fonts.bodySemiBold,
    color: Colors.tertiary,
  },
  total: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: Colors.primary,
  },
  items: {
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    gap: Spacing.two,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  itemName: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 13,
    color: Colors.onSurface,
  },
  itemPrice: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
});
