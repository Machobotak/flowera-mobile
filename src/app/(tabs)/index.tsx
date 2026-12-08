import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import FloristCard from '@/components/cards/florist-card';
import ProductCard from '@/components/cards/product-card';
import BuyerNavbar from '@/components/layout/navbar/buyer-navbar';
import {
  Colors,
  Fonts,
  MarginMobile,
  MaxContentWidth,
  Radius,
  ShadowFloat,
  ShadowSoft,
  Spacing,
  StackLg,
  StackMd,
} from '@/constants/theme';
import type { HomeData } from '@/data/api/product-api';
import { HERO_SLIDES, type HeroSlide } from '@/data/home';
import { useCategoryProducts, useHomeData } from '@/hooks/use-home-data';
import { formatRupiah } from '@/utils/format';

/* ──────────────────────────── Helpers ──────────────────────────── */

const FALLBACK_PRODUCT_IMAGE =
  'https://ui-avatars.com/api/?name=P&background=8c4a5c&color=fff';

/* ──────────────────────────── Welcome ──────────────────────────── */

function firstNameOf(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim();
  return trimmed.length === 0 ? '' : trimmed.split(/\s+/)[0];
}

function WelcomeGreeting() {
  const { user, isLoading } = useAuth();

  // Selama sesi dipulihkan, jangan render sapaan supaya tidak berkedip
  // dari sapaan generik ke nama user.
  if (isLoading) return null;

  const firstName = firstNameOf(user?.name);

  return (
    <View style={styles.greeting}>
      <Text style={styles.greetingTitle}>
        {firstName ? `Halo, ${firstName}!` : 'Halo, Sahabat Flowera!'}
      </Text>
      <Text style={styles.greetingSubtitle}>
        {firstName
          ? 'Selamat datang kembali. Mau kirim bunga untuk siapa hari ini?'
          : 'Selamat datang di Flowera. Temukan buket terbaik untuk orang tersayang.'}
      </Text>
    </View>
  );
}

/* ──────────────────────────── Hero Carousel ──────────────────────────── */

const HeroCarousel = React.memo(function HeroCarousel({
  width,
}: {
  width: number;
}) {
  const listRef = useRef<FlatList<HeroSlide>>(null);
  const currentRef = useRef(0);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Web: aspect-[4/3] untuk mobile, aspect-[21/9] untuk desktop.
  const height = (width * 3) / 4;

  // Auto-advance tiap 15 detik, sama seperti web.
  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setInterval> | null = null;
      const startTimer = (): void => {
        if (timer !== null) return;
        timer = setInterval(() => {
          const next = (currentRef.current + 1) % HERO_SLIDES.length;
          currentRef.current = next;
          setCurrentSlide(next);
          listRef.current?.scrollToOffset({
            offset: next * width,
            animated: true,
          });
        }, 15000);
      };
      const stopTimer = (): void => {
        if (timer === null) return;
        clearInterval(timer);
        timer = null;
      };

      if (AppState.currentState === 'active') startTimer();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') startTimer();
        else stopTimer();
      });

      return () => {
        stopTimer();
        subscription.remove();
      };
    }, [width]),
  );

  // Kalau user menggeser manual, indikator ikut menyesuaikan.
  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    currentRef.current = index;
    setCurrentSlide(index);
  };

  const goToSlide = useCallback(
    (index: number) => {
      currentRef.current = index;
      setCurrentSlide(index);
      listRef.current?.scrollToOffset({ offset: index * width, animated: true });
    },
    [width],
  );

  return (
    <View style={[styles.heroWrapper, { height }]}>
      <FlatList
        ref={listRef}
        data={HERO_SLIDES}
        keyExtractor={(_, idx) => `hero-${idx}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => (
          <View style={{ width, height }}>
            <Image
              source={{ uri: item.image }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessibilityLabel={`${item.title} ${item.subtitle}`}
              transition={300}
            />
            {/* Web: bg-gradient-to-r from-on-surface/60 to-transparent */}
            <LinearGradient
              colors={['rgba(32, 26, 27, 0.6)', 'rgba(32, 26, 27, 0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroContent}>
              <Text style={styles.heroTitle}>
                {item.title}
                {'\n'}
                <Text style={styles.heroSubtitle}>{item.subtitle}</Text>
              </Text>
              <Text style={styles.heroDesc}>{item.desc}</Text>
              <TouchableOpacity style={styles.heroButton} activeOpacity={0.85}>
                <Text style={styles.heroButtonText}>Shop The Collection</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* Indicators */}
      <View style={styles.dots}>
        {HERO_SLIDES.map((_, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={() => goToSlide(idx)}
            activeOpacity={0.8}
            style={[styles.dot, currentSlide === idx && styles.dotActive]}
          />
        ))}
      </View>
    </View>
  );
});

interface ExploreSectionProps {
  contentWidth: number;
  home: HomeData;
  isLoading: boolean;
  error: string | null;
  onRetry(): void;
}

function ExploreSection({
  contentWidth,
  home,
  isLoading,
  error,
  onRetry,
}: ExploreSectionProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'florists'>(
    'products',
  );
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  /**
   * Dua jalur data berjalan bersamaan:
   * - sinkron: filter kategori di memori dari data yang sudah dimuat, tampil
   *   seketika saat chip ditekan;
   * - asinkron: `GET /user/product/categories/:id`; hasilnya menggantikan
   *   filter lokal begitu response tiba.
   */
  const category = useCategoryProducts(selectedCategory, home.products);
  const localProducts = useMemo(
    () =>
      selectedCategory === null
        ? home.products
        : home.products.filter((p) => p.category_id === selectedCategory),
    [home.products, selectedCategory],
  );
  const displayProducts = useMemo(
    () =>
      (category.products ?? localProducts).filter(
        (p) => p.name && p.name !== 'Unknown',
      ),
    [category.products, localProducts],
  );
  const categoryError = selectedCategory === null ? null : category.error;
  const categoryIsLoading = selectedCategory !== null && category.isLoading;

  // Dua kolom dengan gutter, dihitung supaya tidak pernah meluber.
  const cardWidth = (contentWidth - Spacing.three) / 2;
  const productCardStyle = useMemo(() => ({ width: cardWidth }), [cardWidth]);
  const openProduct = useCallback((productId: number) => {
    router.push({
      pathname: '/product/[id]',
      params: { id: String(productId) },
    });
  }, []);

  return (
    <View style={styles.explore}>
      {/* Status sinkronisasi — seed/lokal tetap tampil selama request jalan */}
      {isLoading && (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.statusText}>
            Menyinkronkan produk dari Flowera API…
          </Text>
        </View>
      )}
      {error && (
        <View style={styles.errorBanner}>
          <MaterialIcons name="cloud-off" size={20} color={Colors.error} />
          <Text style={styles.errorText}>
            {error} Data lokal tetap ditampilkan.
          </Text>
          <TouchableOpacity onPress={onRetry} activeOpacity={0.8}>
            <Text style={styles.retryText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Category chips — hanya untuk tab produk */}
      {activeTab === 'products' && (
        <View style={styles.categoryBlock}>
          <View style={styles.categoryHeader}>
            <Text style={styles.sectionTitle}>Belanja Sesuai Kebutuhan</Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.linkText}>Lihat Semua</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}>
            <TouchableOpacity
              onPress={() => setSelectedCategory(null)}
              activeOpacity={0.8}
              style={[
                styles.chip,
                selectedCategory === null && styles.chipActive,
              ]}>
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === null && styles.chipTextActive,
                ]}>
                Semua
              </Text>
            </TouchableOpacity>

            {home.categories.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.8}
                  style={[styles.chip, isActive && styles.chipActive]}>
                  <Text
                    style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {cat.title}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.chip, styles.chipCustom]}>
              <MaterialIcons name="brush" size={16} color={Colors.onPrimary} />
              <Text style={[styles.chipText, styles.chipTextActive]}>
                Custom Bouquet
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {categoryIsLoading && (
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.statusText}>Memuat produk kategori…</Text>
            </View>
          )}
          {categoryError && (
            <View style={styles.errorBanner}>
              <MaterialIcons name="cloud-off" size={20} color={Colors.error} />
              <Text style={styles.errorText}>{categoryError}</Text>
              <TouchableOpacity onPress={category.retry} activeOpacity={0.8}>
                <Text style={styles.retryText}>Coba Lagi</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          onPress={() => setActiveTab('products')}
          activeOpacity={0.8}
          style={[
            styles.tabItem,
            activeTab === 'products' && styles.tabItemActive,
          ]}>
          <Text
            style={[
              styles.tabText,
              activeTab === 'products' && styles.tabTextActive,
            ]}>
            Trending Bouquets
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('florists')}
          activeOpacity={0.8}
          style={[
            styles.tabItem,
            activeTab === 'florists' && styles.tabItemActive,
          ]}>
          <Text
            style={[
              styles.tabText,
              activeTab === 'florists' && styles.tabTextActive,
            ]}>
            Nearby Florists
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'products' ? (
        displayProducts.length > 0 ? (
          <View style={styles.grid}>
            {displayProducts.map((product) => (
              <ProductCard
                key={product.id}
                productId={product.id}
                style={productCardStyle}
                name={product.name}
                florist={product.store?.name || 'Flowera'}
                price={formatRupiah(product.price)}
                rating={product.rating > 0 ? product.rating.toString() : 'Baru'}
                location={product.store?.city || 'Lokasi belum tersedia'}
                sold={
                  product.sold && product.sold > 0
                    ? `${product.sold} terjual`
                    : 'Produk baru'
                }
                image={
                  product.product_image[0]?.image_url ?? FALLBACK_PRODUCT_IMAGE
                }
                imageAlt={product.name}
                onPress={openProduct}
              />
            ))}
          </View>
        ) : categoryIsLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.emptyDesc}>Memuat produk kategori…</Text>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <MaterialIcons
              name="search-off"
              size={64}
              color={Colors.outline}
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyTitle}>
              Belum ada produk di kategori ini
            </Text>
            <Text style={styles.emptyDesc}>
              Coba pilih kategori lain atau lihat semua produk.
            </Text>
          </View>
        )
      ) : (
        <View style={styles.floristList}>
          {home.stores.map((florist) => (
            <FloristCard
              key={florist.id}
              name={florist.name}
              location={florist.city}
              distance="Dekat Anda"
              avatar={florist.logo}
              avatarAlt={florist.name}
            />
          ))}
        </View>
      )}

      {/* Load more — di web muncul kalau data yang dimuat sudah 50 item */}
      {((activeTab === 'products' && displayProducts.length >= 50) ||
        (activeTab === 'florists' && home.stores.length >= 50)) && (
        <View style={styles.loadMoreWrapper}>
          <TouchableOpacity style={styles.loadMoreButton} activeOpacity={0.8}>
            <Text style={styles.loadMoreText}>Muat Lebih Banyak</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

/* ──────────────────────────── Page ──────────────────────────── */

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { data, isLoading, isRefreshing, error, refresh } = useHomeData();

  // Web: max-w-container-max + px-margin-mobile, jadi konten dibatasi 800px.
  const contentWidth = Math.min(width, MaxContentWidth) - MarginMobile * 2;

  return (
    <View style={styles.screen}>
      <BuyerNavbar />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + StackLg },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}>
        <WelcomeGreeting />
        <HeroCarousel width={contentWidth} />
        <ExploreSection
          contentWidth={contentWidth}
          home={data}
          isLoading={isLoading}
          error={error}
          onRetry={refresh}
        />
      </ScrollView>
    </View>
  );
}

/* ──────────────────────────── Styles ──────────────────────────── */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: MarginMobile,
    paddingTop: StackMd,
    gap: StackLg,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
  },

  /* Welcome */
  greeting: {
    gap: Spacing.half,
  },
  greetingTitle: {
    fontFamily: Fonts.headline,
    fontSize: 22,
    lineHeight: 28,
    color: Colors.onSurface,
  },
  greetingSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.onSurfaceVariant,
  },

  /* Hero */
  heroWrapper: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    ...ShadowFloat,
  },
  heroContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  heroTitle: {
    fontFamily: Fonts.headline,
    fontSize: 20,
    lineHeight: 26,
    color: Colors.onPrimary,
    marginBottom: Spacing.two,
  },
  heroSubtitle: {
    color: Colors.primaryFixed,
  },
  heroDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: Colors.onPrimary,
    opacity: 0.9,
    marginBottom: Spacing.five,
  },
  heroButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.primaryContainer,
    borderRadius: Radius.full,
    ...ShadowSoft,
  },
  heroButtonText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.onPrimaryContainer,
  },
  dots: {
    position: 'absolute',
    bottom: StackMd,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  dotActive: {
    width: 32,
    backgroundColor: Colors.onPrimary,
  },

  /* Explore */
  explore: {
    gap: StackMd,
  },
  categoryBlock: {
    gap: Spacing.three,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: Fonts.headlineMedium,
    fontSize: 20,
    color: Colors.onSurface,
  },
  linkText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.primary,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingBottom: Spacing.one,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.two,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipCustom: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  chipTextActive: {
    color: Colors.onPrimary,
  },

  /* Tabs */
  tabBar: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.outlineVariant,
  },
  tabItem: {
    flex: 1,
    paddingVertical: Spacing.two,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  tabItemActive: {
    backgroundColor: Colors.surfaceContainerLowest,
    ...ShadowSoft,
  },
  tabText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: Colors.primary,
  },

  /* Grid & list */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  floristList: {
    gap: Spacing.three,
  },

  /* Empty state */
  emptyState: {
    paddingVertical: 64,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.outlineVariant,
  },

  /* Status sinkronisasi & error */
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.one,
  },
  statusText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.md,
    backgroundColor: Colors.errorContainer,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.error,
  },
  retryText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.error,
  },
  emptyIcon: {
    opacity: 0.5,
    marginBottom: Spacing.three,
  },
  emptyTitle: {
    fontFamily: Fonts.headline,
    fontSize: 16,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: Spacing.one,
  },

  /* Load more */
  loadMoreWrapper: {
    alignItems: 'center',
    paddingTop: StackMd,
  },
  loadMoreButton: {
    paddingHorizontal: Spacing.six,
    paddingVertical: Spacing.two,
    borderRadius: Radius.full,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  loadMoreText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.primary,
  },
});
