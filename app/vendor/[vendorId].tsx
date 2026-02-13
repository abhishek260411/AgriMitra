import { useCart } from '@/contexts/CartContext';
import { Product } from '@/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { db } from '@lib/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { collection, doc, query as firestoreQuery, getDoc, onSnapshot, where } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;

type Vendor = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  location: string;
  description?: string;
  rating?: number;
  totalProducts?: number;
  joinedDate?: string;
  verified?: boolean;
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
      if (trimmed.length > 0) {
        return trimmed;
      }
    }
  }

  return undefined;
};

export default function VendorProfileScreen() {
  const { vendorId } = useLocalSearchParams<{ vendorId: string }>();
  const router = useRouter();
  const { addItem } = useCart();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'products' | 'info'>('products');

  useEffect(() => {
    if (!vendorId) {
      setLoading(false);
      return;
    }

    let unsubscribe: (() => void) | undefined;

    const loadVendorData = async () => {
      try {
        setLoading(true);

        // Load vendor information
        if (!db) throw new Error('Database not initialized');
        const vendorDocRef = doc(db, 'users', vendorId);
        const vendorDocSnap = await getDoc(vendorDocRef);

        if (vendorDocSnap.exists()) {
          const vendorData = vendorDocSnap.data();
          setVendor({
            id: vendorDocSnap.id,
            name: vendorData.name || vendorData.displayName || 'Unknown Vendor',
            email: vendorData.email || '',
            phone: vendorData.phone || '',
            location: vendorData.location || 'Unknown Location',
            description: vendorData.description || '',
            rating: vendorData.rating || 0,
            totalProducts: vendorData.totalProducts || 0,
            joinedDate: vendorData.joinedDate || '',
            verified: vendorData.verified || false,
          });
        }

        // Load vendor's products
        if (!db) throw new Error('Database not initialized');
        const productsRef = collection(db, 'products');
        const q = firestoreQuery(productsRef, where('vendorId', '==', vendorId));

        unsubscribe = onSnapshot(q,
          (snapshot) => {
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
                const normalizedCategory = typeof data.category === 'string' ? data.category.toLowerCase() : data.category;
                productsData.push({
                  id: doc.id,
                  title: data.title || data.name || 'Unknown Product',
                  price: Number(data.price) || 0,
                  unit: data.unit || data.weight || 'kg',
                  location: data.location || data.origin || data.region || 'Unknown Location',
                  category: normalizedCategory,
                  imageUrl: resolveImageUrl(data) || '',
                  stock: Number(data.stock) || Number(data.quantity) || Number(data.available) || 0,
                  vendorName: data.vendorName || data.farmer || data.seller || data.producer || 'Unknown Vendor',
                  status: typeof data?.status === 'string' ? data.status : undefined,
                  deleted: data?.deleted === true ? true : undefined,
                  isDeleted: data?.isDeleted === true ? true : undefined,
                });
              }
            });

            setProducts(productsData);
            setLoading(false);
          },
          (error) => {
            console.error('❌ Firestore error:', error);
            setProducts([]);
            setLoading(false);
          }
        );
      } catch (error) {
        console.error('❌ Failed to load vendor data:', error);
        setLoading(false);
      }
    };

    loadVendorData();
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [vendorId]);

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
      location: product.location,
    });
    console.log(`✅ Added ${product.title} to cart`);
  };

  // Enhanced Product Card Component
  function ProductCard({ item }: { item: Product }) {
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
          {/* Product Image */}
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.productImage, styles.placeholderImage]}>
              <Ionicons name="image-outline" size={24} color="#ccc" />
            </View>
          )}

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
                  colors={['#4CAF50', '#66BB6A']}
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
            <Text style={styles.headerSubtitle}>Loading vendor profile...</Text>
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading vendor information...</Text>
        </View>
      </View>
    );
  }

  // Vendor not found
  if (!vendor) {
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
            <Text style={styles.headerSubtitle}>Vendor Not Found</Text>
          </View>
        </LinearGradient>
        <View style={styles.errorContainer}>
          <Ionicons name="person-outline" size={64} color="#81C784" />
          <Text style={styles.errorTitle}>Vendor not found</Text>
          <Text style={styles.errorText}>The vendor you're looking for doesn't exist or may have been removed.</Text>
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
      {/* Vendor Header */}
      <LinearGradient
        colors={['#4CAF50', '#66BB6A', '#81C784']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>👨‍🌾 {vendor.name}</Text>
          <Text style={styles.headerSubtitle}>Agricultural Products Vendor</Text>
          <View style={styles.vendorStats}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{products.length}</Text>
              <Text style={styles.statLabel}>Products</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{vendor.rating || '4.5'}⭐</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{vendor.verified ? '✅' : '⏳'}</Text>
              <Text style={styles.statLabel}>Verified</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'products' && styles.activeTab]}
          onPress={() => setActiveTab('products')}
        >
          <Text style={[styles.tabText, activeTab === 'products' && styles.activeTabText]}>
            Products ({products.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'info' && styles.activeTab]}
          onPress={() => setActiveTab('info')}
        >
          <Text style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>
            Info
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      {activeTab === 'products' ? (
        <ScrollView
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          {products.length > 0 ? (
            <View style={styles.productsContainer}>
              <FlatList
                data={products}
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
              <Ionicons name="storefront-outline" size={48} color="#81C784" />
              <Text style={styles.emptyTitle}>No products available</Text>
              <Text style={styles.emptyText}>This vendor hasn't listed any products yet.</Text>
            </View>
          )}
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          <View style={styles.infoContainer}>
            {/* Vendor Info Cards */}
            <View style={styles.infoCard}>
              <Ionicons name="location-outline" size={24} color="#4CAF50" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Location</Text>
                <Text style={styles.infoValue}>{vendor.location}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Ionicons name="mail-outline" size={24} color="#4CAF50" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{vendor.email}</Text>
              </View>
            </View>

            {vendor.phone && (
              <View style={styles.infoCard}>
                <Ionicons name="call-outline" size={24} color="#4CAF50" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Phone</Text>
                  <Text style={styles.infoValue}>{vendor.phone}</Text>
                </View>
              </View>
            )}

            {vendor.description && (
              <View style={styles.infoCard}>
                <Ionicons name="information-circle-outline" size={24} color="#4CAF50" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>About</Text>
                  <Text style={styles.infoValue}>{vendor.description}</Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      )}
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
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '500',
  },
  vendorStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: isSmallScreen ? 16 : 18,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: isSmallScreen ? 10 : 12,
    color: 'rgba(255,255,255,0.8)',
    fontWeight: '500',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: isSmallScreen ? 16 : 20,
    borderRadius: 12,
    padding: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#4CAF50',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeTabText: {
    color: '#fff',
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
    elevation: 4,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  productCardGradient: {
    borderRadius: 16,
    padding: 12,
  },
  productImage: {
    width: '100%',
    height: 100,
    borderRadius: 8,
    marginBottom: 8,
  },
  placeholderImage: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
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
  infoContainer: {
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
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
