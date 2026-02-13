import { useCart } from '@/contexts/CartContext';
import { CATEGORIES, Category, Product, normalizeCategory } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { db } from '@lib/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, query as firestoreQuery, onSnapshot, where } from 'firebase/firestore';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;

export default function CategoryDetailScreen() {
  const { category: categoryParam } = useLocalSearchParams<{ category: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchBarScale] = useState(new Animated.Value(1));

  // Convert URL param to category type
  const category = categoryParam?.toLowerCase() as Category;
  const isValidCategory = CATEGORIES.includes(category);

  // Load products for specific category
  useEffect(() => {
    if (!category || !isValidCategory) {
      setLoading(false);
      return;
    }

    const loadCategoryProducts = () => {
      try {
        setLoading(true);
        console.log(`🔍 Loading products for category: ${category}`);

        if (!db) throw new Error('Database not initialized');
        const productsRef = collection(db!, 'products');
        const q = firestoreQuery(productsRef, where('category', '==', category));

        const unsubscribe = onSnapshot(q,
          (snapshot) => {
            console.log(`📊 Received ${snapshot.size} products for category: ${category}`);
            const productsData: Product[] = [];

            snapshot.forEach((doc) => {
              const data = doc.data();

              const status = typeof data?.status === 'string' ? data.status.trim().toLowerCase() : undefined;
              const isDeleted = data?.deleted === true || data?.isDeleted === true || status === 'deleted';

              if (isDeleted) {
                console.log(`🗑️ Skipping deleted product ${doc.id}`);
                return;
              }

              if ((data.title || data.name) && data.price) {
                productsData.push({
                  id: doc.id,
                  title: data.title || data.name || 'Unknown Product',
                  price: Number(data.price) || 0,
                  unit: data.unit || data.weight || 'kg',
                  location: data.location || data.origin || data.region || 'Unknown Location',
                  category: typeof data.category === 'string' ? data.category.toLowerCase() : data.category,
                  imageUrl: data.imageUrl || data.image || '',
                  stock: Number(data.stock) || Number(data.quantity) || Number(data.available) || 0,
                  vendorName: data.vendorName || data.farmer || data.seller || data.producer || 'Unknown Vendor',
                });
                console.log(`✅ Added: ${(data.title || data.name)}`);
              }
            });

            console.log(`🎯 Total products in ${category}: ${productsData.length}`);
            setProducts(productsData);
            setLoading(false);
          },
          (error) => {
            console.error('❌ Firestore error:', error);
            setProducts([]);
            setLoading(false);
          }
        );

        return unsubscribe;
      } catch (error) {
        console.error('❌ Failed to setup Firestore listener:', error);
        setLoading(false);
        return () => { };
      }
    };

    const unsubscribe = loadCategoryProducts();
    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [category, isValidCategory]);

  // Add product to cart function
  const addToCart = (product: Product) => {
    addItem({
      id: product.id,
      title: product.title,
      price: product.price,
      unit: product.unit,
      imageUrl: product.imageUrl || '',
      category: product.category,
      vendorName: product.vendorName,
    });
  };

  // Filter products based on search query and exclude deleted ones
  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return products
      .filter((product) => {
        const matchesCategory = product.category === category;
        const matchesSearch = !normalizedQuery
          ? true
          : product.title.toLowerCase().includes(normalizedQuery) ||
          product.vendorName.toLowerCase().includes(normalizedQuery) ||
          product.location.toLowerCase().includes(normalizedQuery);
        const isDeleted = product.status?.toLowerCase() === 'deleted' ||
          product.deleted === true ||
          product.isDeleted === true;

        return matchesCategory && matchesSearch && !isDeleted;
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [products, query, category]);
  const handleSearchFocus = () => {
    Animated.spring(searchBarScale, {
      toValue: 1.02,
      useNativeDriver: true,
    }).start();
  };

  const handleSearchBlur = () => {
    Animated.spring(searchBarScale, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  // Category colors mapping
  const categoryColors = {
    fruits: ['#FF6B6B', '#FF8E8E', '#FF6B6B'] as const,
    vegetables: ['#4CAF50', '#66BB6A', '#81C784'] as const,
    crops: ['#2196F3', '#03A9F4', '#00BCD4'] as const,
    dairy: ['#FFC107', '#FF9800', '#FF5722'] as const,
    seeds: ['#9C27B0', '#E91E63', '#673AB7'] as const
  };

  // Enhanced Product Card Component
  function ProductCard({ item }: { item: Product }) {
    const cardColors = categoryColors[item.category as keyof typeof categoryColors] || (['rgba(76, 175, 80, 0.8)', 'rgba(102, 187, 106, 0.6)'] as const);

    return (
      <TouchableOpacity
        style={styles.productCard}
        onPress={() => router.push(`/product/${item.id}` as any)}
        activeOpacity={0.9}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.productCardGradient}
        >
          {/* Product Info */}
          <View style={styles.productInfo}>
            <Text style={styles.productTitle} numberOfLines={2}>{item.title}</Text>
            <Text style={styles.productLocation}>📍 {item.location || 'India'}</Text>
            <View style={styles.productPriceRow}>
              <Text style={styles.productPrice}>₹{Number(item.price).toFixed(2)}/{item.unit}</Text>
              <TouchableOpacity
                style={styles.productAddButton}
                onPress={(e) => {
                  e.stopPropagation();
                  addToCart(item);
                }}
                activeOpacity={0.8}
                hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}
                delayPressIn={0}
              >
                <LinearGradient
                  colors={cardColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.productAddButtonGradient}
                >
                  <Ionicons name="add" size={16} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  // Loading state
  if (loading) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#4CAF50', '#66BB6A', '#81C784']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🌾 Agrimitra</Text>
            <Text style={styles.headerSubtitle}>Loading {normalizeCategory(category)} products...</Text>
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading {normalizeCategory(category)} products...</Text>
        </View>
      </View>
    );
  }

  // Invalid category
  if (!isValidCategory) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#4CAF50', '#66BB6A', '#81C784']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>🌾 Agrimitra</Text>
            <Text style={styles.headerSubtitle}>Category Not Found</Text>
          </View>
        </LinearGradient>
        <View style={styles.errorContainer}>
          <Ionicons name="leaf-outline" size={64} color="#81C784" />
          <Text style={styles.errorTitle}>Category "{category}" not found</Text>
          <Text style={styles.errorText}>Please check the URL or browse categories from the main page.</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <LinearGradient
              colors={['#4CAF50', '#66BB6A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.backButtonGradient}
            >
              <Ionicons name="arrow-back" size={20} color="#fff" />
              <Text style={styles.backButtonText}>Go Back</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Category Header */}
      <LinearGradient
        colors={categoryColors[category as keyof typeof categoryColors] || ['#4CAF50', '#66BB6A', '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>🌾 Agrimitra</Text>
          <Text style={styles.headerSubtitle}>{normalizeCategory(category)} Products</Text>
          <Text style={styles.headerCount}>{filtered.length} products available</Text>

          {/* Search Bar */}
          <Animated.View
            style={[
              styles.searchContainer,
              { transform: [{ scale: searchBarScale }] }
            ]}
          >
            <Ionicons name="search" size={20} color="rgba(255,255,255,0.9)" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Search ${normalizeCategory(category)} products...`}
              value={query}
              onChangeText={setQuery}
              placeholderTextColor="rgba(255,255,255,0.7)"
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
            />
          </Animated.View>
        </View>
      </LinearGradient>

      {/* Products Grid */}
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        bounces={true}
        keyboardShouldPersistTaps="handled"
      >
        {filtered.length > 0 ? (
          <View style={styles.productsContainer}>
            <FlatList
              data={filtered}
              numColumns={2}
              scrollEnabled={false}
              keyExtractor={(item) => item.id}
              columnWrapperStyle={styles.productRow}
              contentContainerStyle={styles.productsGrid}
              renderItem={({ item }) => (
                <View style={styles.productItemContainer}>
                  <ProductCard item={item} />
                </View>
              )}
            />
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="leaf-outline" size={48} color="#81C784" />
            <Text style={styles.emptyTitle}>No {normalizeCategory(category)} found</Text>
            <Text style={styles.emptyText}>
              {query
                ? `No products match "${query}" in ${normalizeCategory(category)} category`
                : `No ${normalizeCategory(category)} products available at the moment.`}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  headerGradient: {
    paddingTop: isSmallScreen ? 50 : 60,
    paddingBottom: isSmallScreen ? 25 : 30,
    borderBottomLeftRadius: isSmallScreen ? 20 : 25,
    borderBottomRightRadius: isSmallScreen ? 20 : 25,
    marginBottom: isSmallScreen ? 16 : 20,
    elevation: 8,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: isSmallScreen ? 16 : 20,
  },
  headerTitle: {
    fontSize: isSmallScreen ? 24 : 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  headerSubtitle: {
    fontSize: 20,
    color: 'rgba(255,255,255,0.95)',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
  },
  headerCount: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 25,
    fontWeight: '500',
  },
  searchContainer: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: isSmallScreen ? 20 : 25,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
    width: '100%',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    height: isSmallScreen ? 45 : 50,
    fontSize: isSmallScreen ? 14 : 16,
    color: '#fff',
    fontWeight: '500',
  },
  scrollContainer: {
    flex: 1,
  },
  productsContainer: {
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  productRow: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  productItemContainer: {
    width: '48%',
  },
  productsGrid: {
    paddingVertical: 8,
  },
  productCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
  },
  productCardGradient: {
    borderRadius: 16,
    padding: 12,
    elevation: 6,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.1)',
  },
  productInfo: {
    alignItems: 'center',
  },
  productTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 4,
    lineHeight: 16,
    textAlign: 'center',
  },
  productLocation: {
    fontSize: 10,
    color: '#4CAF50',
    marginBottom: 8,
    fontWeight: '500',
    textAlign: 'center',
  },
  productPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  productPrice: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2E7D32',
    flex: 1,
    textAlign: 'center',
  },
  productAddButton: {
    borderRadius: isSmallScreen ? 8 : 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    minWidth: isSmallScreen ? 24 : 28,
    minHeight: isSmallScreen ? 24 : 28,
  },
  productAddButtonGradient: {
    width: isSmallScreen ? 24 : 28,
    height: isSmallScreen ? 24 : 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: isSmallScreen ? 8 : 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2E7D32',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#4CAF50',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2E7D32',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#4CAF50',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  backButton: {
    borderRadius: 25,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  backButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '500',
    textAlign: 'center',
  },
});
