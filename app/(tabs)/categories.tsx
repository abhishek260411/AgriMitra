import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity // Added for sidebar items
  ,


  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import ProductCard from '../../components/ProductCard'; // Removed Product from here
import { useCart } from '../../src/contexts/CartContext';
import { useTheme } from '../../src/contexts/ThemeContext'; // Added ThemeContext import
import { db } from '../../src/lib/firebase';
import { Product } from '../../src/types'; // Added Product type import

// Categories Data (Matching Home Screen)
type Category = {
  id: string;
  name: string;
  icon: string;
  color: string;
  image: string;
};

// Categories Data (Matching Home Screen)
const CATEGORIES: Category[] = [
  { id: 'fruits', name: 'Fruits', icon: 'nutrition', color: '#FF6B6B', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=200&h=200&fit=crop' },
  { id: 'vegetables', name: 'Vegetables', icon: 'eco', color: '#4CAF50', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&h=200&fit=crop' },
  { id: 'crops', name: 'Crops', icon: 'grass', color: '#FFD93D', image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=200&h=200&fit=crop' },
  { id: 'dairy', name: 'Dairy', icon: 'water', color: '#4ECDC4', image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=200&h=200&fit=crop' },
  { id: 'seeds', name: 'Seeds', icon: 'spa', color: '#95E1D3', image: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=200&h=200&fit=crop' },
];

// Helper functions
const parseNumericValue = (value: unknown): number => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : NaN;
  if (typeof value === 'string') {
    const normalized = value.trim().replace(/[^\d.,-]/g, '');
    if (!normalized) return NaN;
    const sanitized = normalized.includes(',') && normalized.indexOf(',') > normalized.indexOf('.')
      ? normalized.replace(/\./g, '').replace(/,/g, '.')
      : normalized.replace(/,/g, '');
    const parsed = parseFloat(sanitized);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
};

const extractFirstNumericValue = (value: unknown, visited = new Set<any>()): number | null => {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number' || typeof value === 'string') {
    const parsed = parseNumericValue(value);
    return Number.isNaN(parsed) ? null : parsed;
  }
  if (typeof value !== 'object') return null;
  if (visited.has(value)) return null;
  visited.add(value);
  if (Array.isArray(value)) {
    for (const entry of value) {
      const parsed = extractFirstNumericValue(entry, visited);
      if (parsed !== null) return parsed;
    }
    return null;
  }
  for (const nestedValue of Object.values(value as Record<string, unknown>)) {
    const parsed = extractFirstNumericValue(nestedValue, visited);
    if (parsed !== null) return parsed;
  }
  return null;
};

const extractNumericField = (source: Record<string, any>, keys: string[]): number | null => {
  for (const key of keys) {
    const value = source?.[key];
    const parsed = extractFirstNumericValue(value);
    if (parsed !== null) return parsed;
  }
  return null;
};

const resolveImageUrl = (data: Record<string, any>): string | undefined => {
  const candidates: Array<unknown> = [
    data?.imageUrl,
    data?.imageURL,
    data?.image,
    data?.photo,
    Array.isArray(data?.images) ? data.images[0] : undefined,
    Array.isArray(data?.imageUrls) ? data.imageUrls[0] : undefined,
    Array.isArray(data?.photos) ? data.photos[0] : undefined,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return undefined;
};

export default function CategoriesScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { colors, isDarkMode } = useTheme(); // Added useTheme hook
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(CATEGORIES[0].id); // Changed initial state
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);

  type ToastState = {
    visible: boolean;
    title: string;
    message: string;
    icon: keyof typeof MaterialIcons.glyphMap;
    accentColor: string;
  };
  type ToastConfig = Omit<ToastState, 'visible'> & { duration?: number };

  const [toast, setToast] = useState<ToastState>({
    visible: false,
    title: '',
    message: '',
    icon: 'check-circle',
    accentColor: '#2E7D32',
  });
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { addItem } = useCart();
  const insets = useSafeAreaInsets();

  // Handle initial category from params
  useEffect(() => {
    if (params.category && typeof params.category === 'string') {
      setSelectedCategory(params.category);
    }
  }, [params.category]);

  // Fetch products from Firestore
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        if (!db) {
          console.warn('Firestore is not initialized');
          setIsLoading(false);
          return;
        }

        let q;
        const productsRef = collection(db, 'products');

        if (selectedCategory === 'all') {
          // Limit 'all' category to 20 items for performance
          q = query(productsRef, limit(20));
        } else {
          // Filter by category server-side
          q = query(productsRef, where('category', '==', selectedCategory), limit(20));
        }

        const querySnapshot = await getDocs(q);
        const productsData = querySnapshot.docs
          .map((doc) => {
            const data = doc.data() as Record<string, any>;

            const rawTitle = data?.title ?? data?.name ?? '';
            const rawCategory = data?.category ?? data?.type ?? '';
            const status = typeof data?.status === 'string' ? data.status.trim().toLowerCase() : undefined;
            const isDeleted = data?.deleted === true || data?.isDeleted === true || status === 'deleted';

            const price = extractNumericField(data, [
              'price', 'cost', 'amount', 'sellingPrice', 'selling_price',
              'salePrice', 'sale_price', 'pricePerKg', 'price_per_kg',
              'pricePerUnit', 'price_per_unit', 'mrp', 'marketPrice',
              'market_price', 'sp', 'dp', 'pricing'
            ]);

            if (!rawTitle || !rawCategory || price === null || isDeleted) {
              return null;
            }

            return {
              id: doc.id,
              title: String(rawTitle),
              category: typeof rawCategory === 'string' ? rawCategory.toLowerCase() : String(rawCategory),
              price,
              originalPrice: data?.originalPrice || data?.mrp || (price * 1.2), // Mock original price if missing
              unit: data?.unit ?? data?.weight ?? data?.quantityType ?? 'unit',
              vendorName: data?.vendorName ?? data?.farmer ?? data?.seller ?? data?.producer ?? 'Unknown Vendor',
              location: data?.location ?? data?.origin ?? data?.region ?? 'Pune, MH',
              stock: (() => {
                const stockValue = extractNumericField(data, [
                  'stock', 'quantity', 'available', 'inventory',
                  'inventoryCount', 'stock_quantity', 'stockQuantity', 'qty'
                ]);
                return stockValue !== null ? stockValue : 0;
              })(),
              imageUrl: resolveImageUrl(data),
              rating: Number.isFinite(Number(data?.rating)) ? Number(data?.rating) : 4.5,
              isFavorite: false, // Default
            } as Product;
          })
          .filter((product): product is Product => product !== null);

        setProducts(productsData);
        setFilteredProducts(productsData);
      } catch (error) {
        console.error('Error fetching products:', error);
        Alert.alert('Error', 'Failed to load products. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [selectedCategory]);

  const showToast = useCallback(({ duration = 2400, ...config }: ToastConfig) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ visible: true, ...config });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
      toastTimeoutRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  // Filter products locally for search query only
  useEffect(() => {
    let result = products;

    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      result = result.filter((product) =>
        product.title.toLowerCase().includes(query) ||
        (product.vendorName ? product.vendorName.toLowerCase().includes(query) : false)
      );
    }

    setFilteredProducts(result);
  }, [searchQuery, products]);

  const handleAddToCart = async (product: Product) => {
    try {
      setAddingProductId(product.id);
      await addItem({
        id: product.id,
        title: product.title,
        price: product.price,
        unit: product.unit,
        imageUrl: product.imageUrl ?? '',
        category: product.category,
        vendorName: product.vendorName,
        location: product.location
      });
      showToast({
        title: 'Added to cart',
        message: `${product.title} added`,
        icon: 'shopping-cart',
        accentColor: '#2E7D32',
        duration: 1500,
      });
    } catch (error) {
      console.error('Error adding to cart:', error);
      showToast({
        title: 'Error',
        message: 'Failed to add item',
        icon: 'error-outline',
        accentColor: '#C62828',
      });
    } finally {
      setAddingProductId(null);
    }
  };

  const renderProductItem = useCallback(({ item }: { item: Product }) => (
    <ProductCard
      item={item}
      onPress={() => router.push({ pathname: '/product/product-detail', params: { id: item.id } })}
      onAddToCart={() => handleAddToCart(item)}
      isAdding={addingProductId === item.id}
      onToggleFavorite={() => { }} // Placeholder
    />
  ), [addingProductId]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.headerContainer, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.searchContainer}>
            <MaterialIcons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
            <TextInput
              style={[styles.searchInput, { color: colors.text, backgroundColor: isDarkMode ? '#333' : '#F5F7FA' }]}
              placeholder="Search products..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.textSecondary}
            />
          </View>
        </View>

        <View style={styles.contentContainer}>
          {/* Sidebar Categories */}
          <View style={[styles.sidebar, { backgroundColor: isDarkMode ? '#1E1E1E' : '#F8F9FA', borderRightColor: colors.border }]}>
            <FlatList
              data={CATEGORIES}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sidebarContent}
              renderItem={({ item }) => (
                <TouchableOpacity // Changed from Pressable to TouchableOpacity
                  style={[
                    styles.sidebarItem,
                    selectedCategory === item.id && [styles.sidebarItemSelected, { backgroundColor: isDarkMode ? '#333' : '#fff' }] // Adjusted background for selected
                  ]}
                  onPress={() => setSelectedCategory(item.id)}
                >
                  <View style={[
                    styles.sidebarIconContainer,
                    selectedCategory === item.id && styles.sidebarIconContainerSelected,
                  ]}>
                    {item.image ? ( // Conditional rendering for image or icon
                      <Image
                        source={{ uri: item.image }}
                        style={styles.categoryImage}
                      />
                    ) : (
                      <MaterialIcons
                        name={item.icon as any}
                        size={24}
                        color={selectedCategory === item.id ? '#2E7D32' : colors.textSecondary}
                      />
                    )}
                  </View>
                  <Text style={[
                    styles.sidebarText,
                    { color: colors.textSecondary }, // Default text color
                    selectedCategory === item.id && styles.sidebarTextSelected
                  ]}>
                    {item.name}
                  </Text>
                  {selectedCategory === item.id && (
                    <View style={[styles.activeIndicator, { backgroundColor: item.color }]} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>

          {/* Products Grid */}
          <View style={[styles.mainContent, { backgroundColor: colors.background }]}>
            <View style={styles.categoryHeader}>
              <Text style={[styles.categoryTitle, { color: colors.text }]}>
                {CATEGORIES.find(c => c.id === selectedCategory)?.name || 'Products'}
              </Text>
              <Text style={[styles.itemCount, { color: colors.textSecondary }]}>
                {filteredProducts.length} items
              </Text>
            </View>

            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2E7D32" />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading products...</Text>
              </View>
            ) : filteredProducts.length > 0 ? (
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) => item.id}
                renderItem={renderProductItem}
                numColumns={2}
                contentContainerStyle={[styles.productsList, { paddingBottom: 24 + insets.bottom }]}
                columnWrapperStyle={styles.productsRow}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyContainer}>
                <MaterialIcons name="search-off" size={48} color="#ccc" />
                <Text style={styles.emptyText}>No products found</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Toast Notification */}
      {toast.visible && (
        <View style={[styles.toastContainer, { bottom: 20 + insets.bottom }]}>
          <View style={[styles.toastContent, { borderLeftColor: toast.accentColor }]}>
            <MaterialIcons name={toast.icon} size={20} color={toast.accentColor} style={{ marginRight: 8 }} />
            <View style={styles.toastTextWrapper}>
              <Text style={styles.toastTitle}>{toast.title}</Text>
              <Text style={styles.toastMessage}>{toast.message}</Text>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F7FA',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#333',
  },
  contentContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 90,
    backgroundColor: '#F8F9FA',
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  sidebarContent: {
    paddingVertical: 10,
  },
  sidebarItem: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    position: 'relative',
  },
  sidebarItemSelected: {
    backgroundColor: '#fff',
  },
  sidebarIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  sidebarIconContainerSelected: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  categoryImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  sidebarText: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  sidebarTextSelected: {
    color: '#2E7D32',
    fontWeight: '700',
  },
  activeIndicator: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
  },
  mainContent: {
    flex: 1,
    backgroundColor: '#fff',
  },
  categoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  itemCount: {
    fontSize: 12,
    color: '#888',
  },
  productsList: {
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  productsRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  emptyText: {
    marginTop: 12,
    color: '#999',
    fontSize: 14,
  },
  toastContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  toastTextWrapper: {
    flex: 1,
  },
  toastTitle: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  toastMessage: {
    color: '#ccc',
    fontSize: 12,
  },
});
