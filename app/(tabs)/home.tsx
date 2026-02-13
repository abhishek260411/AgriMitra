import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import ProductCard, { Product } from '../../components/ProductCard';
import { useCart } from '../../src/contexts/CartContext';
import { useTheme } from '../../src/contexts/ThemeContext';
import { db } from '../../src/lib/firebase';

const { width: screenWidth } = Dimensions.get('window');

// Real category data
const CATEGORIES = [
  { id: 'fruits', name: 'Fruits', icon: 'nutrition', color: '#FF6B6B', image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=200&h=200&fit=crop' },
  { id: 'vegetables', name: 'Vegetables', icon: 'leaf', color: '#4CAF50', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&h=200&fit=crop' },
  { id: 'crops', name: 'Crops', icon: 'flower', color: '#FFD93D', image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=200&h=200&fit=crop' },
  { id: 'dairy', name: 'Dairy', icon: 'water', color: '#4ECDC4', image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=200&h=200&fit=crop' },
  { id: 'seeds', name: 'Seeds', icon: 'flower-outline', color: '#95E1D3', image: 'https://images.unsplash.com/photo-1615485500704-8e990f9900f7?w=200&h=200&fit=crop' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { colors, isDarkMode } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [flashSaleProducts, setFlashSaleProducts] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { addItem } = useCart();
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [deliveryLocation, setDeliveryLocation] = useState('Pune, Maharashtra');

  // Flash Sale Timer State (24 hours countdown)
  const [timeLeft, setTimeLeft] = useState({ hours: 23, minutes: 59, seconds: 59 });

  // Timer Logic
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else {
          clearInterval(timer);
          return prev;
        }
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (val: number) => val.toString().padStart(2, '0');



  // Helper function to extract numeric price from complex structures
  const extractPrice = (priceData: any): number => {
    if (typeof priceData === 'number') {
      return priceData;
    }
    if (typeof priceData === 'string') {
      const parsed = parseFloat(priceData.replace(/[^0-9.]/g, ''));
      return isNaN(parsed) ? 0 : parsed;
    }
    if (typeof priceData === 'object' && priceData !== null) {
      // Try common price field names
      const priceFields = ['price', 'amount', 'value', 'cost', 'sellingPrice', 'mrp'];
      for (const field of priceFields) {
        if (priceData[field] !== undefined) {
          const extracted = extractPrice(priceData[field]);
          if (extracted > 0) return extracted;
        }
      }
      // Try first numeric value in object
      for (const value of Object.values(priceData)) {
        const extracted = extractPrice(value);
        if (extracted > 0) return extracted;
      }
    }
    return 0;
  };

  const fetchProducts = useCallback(async () => {
    try {
      if (!db) {
        console.warn('Firestore is not initialized');
        return;
      }

      // Fetch General Products
      const productsQuery = query(
        collection(db, 'products'),
        limit(20)
      );

      const querySnapshot = await getDocs(productsQuery);

      const allProducts = querySnapshot.docs
        .map((doc) => {
          const data = doc.data();
          const price = extractPrice(data.price);

          return {
            id: doc.id,
            title: data.title || data.name || 'Product',
            price: price,
            originalPrice: data.originalPrice || data.mrp || (price * 1.1),
            unit: data.unit || data.weight || data.quantityType || 'unit',
            imageUrl: data.imageUrl || data.image,
            category: data.category || 'other',
            vendorName: data.vendorName || data.farmer || data.seller || 'Vendor',
            rating: typeof data.rating === 'number' ? data.rating : 4.5,
            stock: typeof data.stock === 'number' ? data.stock : (typeof data.quantity === 'number' ? data.quantity : 0),
            isFavorite: false,
            location: data.location || 'Unknown Location',
          } as Product;
        })
        .filter(p => p.stock > 0 && p.price > 0);

      // Set Flash Sale products (items with >20% discount)
      const flashSaleItems = allProducts
        .filter(p => p.originalPrice && p.originalPrice > p.price * 1.2)
        .slice(0, 8);

      if (flashSaleItems.length > 0) {
        setFlashSaleProducts(flashSaleItems);
      } else {
        // Fallback: use first 8 products if no high discount items
        setFlashSaleProducts(allProducts.slice(0, 8));
      }

    } catch (error) {
      console.error('Error fetching products:', error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProducts();
  };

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
    } catch (error) {
      console.error('Error adding to cart:', error);
    } finally {
      setAddingProductId(null);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2E7D32']} />}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.locationContainer}
            onPress={() => Alert.alert('Select Location', 'Choose your delivery location', [
              { text: 'Mumbai, Maharashtra', onPress: () => setDeliveryLocation('Mumbai, Maharashtra') },
              { text: 'Pune, Maharashtra', onPress: () => setDeliveryLocation('Pune, Maharashtra') },
              { text: 'Bangalore, Karnataka', onPress: () => setDeliveryLocation('Bangalore, Karnataka') },
              { text: 'Delhi, NCR', onPress: () => setDeliveryLocation('Delhi, NCR') },
              { text: 'Cancel', style: 'cancel' }
            ])}
          >
            <Ionicons name="location" size={20} color="#2E7D32" />
            <View style={styles.locationText}>
              <Text style={[styles.deliverTo, { color: colors.textSecondary }]}>Deliver to</Text>
              <Text style={[styles.location, { color: colors.text }]}>{deliveryLocation}</Text>
            </View>
            <Ionicons name="chevron-down" size={16} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => Alert.alert('Notifications', 'No new notifications')}
          >
            <Ionicons name="notifications-outline" size={24} color={colors.text} />
            <View style={styles.notificationBadge} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={[styles.searchContainer, { backgroundColor: isDarkMode ? '#333' : '#F8F9FA', borderColor: colors.border }]}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search for vegetables, fruits..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#999"
          />
          <TouchableOpacity style={styles.filterBtn}>
            <Ionicons name="options-outline" size={20} color="#2E7D32" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Banner */}
      <View style={styles.bannerSection}>
        <TouchableOpacity style={styles.banner}>
          <LinearGradient
            colors={['#2E7D32', '#4CAF50']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bannerGradient}
          >
            <View style={styles.bannerContent}>
              <View style={styles.bannerText}>
                <Text style={styles.bannerTitle}>Fresh from Farm</Text>
                <Text style={styles.bannerSubtitle}>Get 25% OFF on first order</Text>
                <TouchableOpacity
                  style={styles.bannerButton}
                  onPress={() => router.push('/(tabs)/categories')}
                >
                  <Text style={styles.bannerButtonText}>Shop Now</Text>
                  <Ionicons name="arrow-forward" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
              <Image
                source={{ uri: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=200&h=200&fit=crop' }}
                style={styles.bannerImage}
              />
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Shop by Category</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/categories')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.categoriesGrid}>
          {CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={styles.categoryCard}
              onPress={() => router.push({ pathname: '/(tabs)/categories', params: { category: category.id } })}
            >
              <View style={[styles.categoryIconContainer, { backgroundColor: `${category.color} 15` }]}>
                <Image source={{ uri: category.image }} style={styles.categoryImage} />
              </View>
              <Text style={styles.categoryName}>{category.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Flash Sale Section */}
      {flashSaleProducts.length > 0 && (
        <View style={[styles.section, styles.flashSaleSection]}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Flash Sale</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>Ends in {formatTime(timeLeft.hours)}:{formatTime(timeLeft.minutes)}:{formatTime(timeLeft.seconds)}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/categories')}>
              <Text style={styles.seeAll}>See All</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.flashSaleGrid}>
            {flashSaleProducts.slice(0, 6).map((product) => (
              <ProductCard
                key={product.id}
                item={product}
                onPress={() => router.push({ pathname: '/product/product-detail', params: { id: product.id } })}
                onAddToCart={() => handleAddToCart(product)}
                isAdding={addingProductId === product.id}
              />
            ))}
          </View>
        </View>
      )}


      {/* Special Offers Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Special Offers</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offersList}>
          <TouchableOpacity
            style={[styles.offerCard, { backgroundColor: '#E3F2FD' }]}
            onPress={() => router.push('/(tabs)/categories?category=fruits')}
          >
            <View style={styles.offerContent}>
              <Text style={styles.offerTitle}>Summer Sale</Text>
              <Text style={styles.offerSubtitle}>Up to 40% off on fruits</Text>
            </View>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1596591606975-97ee5cef3a1e?w=200&h=200&fit=crop' }}
              style={styles.offerImage}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.offerCard, { backgroundColor: '#F3E5F5' }]}
            onPress={() => router.push('/(tabs)/categories?category=crops')}
          >
            <View style={styles.offerContent}>
              <Text style={styles.offerTitle}>Bulk Deal</Text>
              <Text style={styles.offerSubtitle}>Buy 5kg Rice, Get 1kg Free</Text>
            </View>
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&h=200&fit=crop' }}
              style={styles.offerImage}
            />
          </TouchableOpacity>
        </ScrollView>
      </View>


      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#fff',
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationText: {
    marginLeft: 4,
  },
  deliverTo: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  location: {
    fontSize: 14,
    color: '#333',
    fontWeight: '700',
  },
  notificationBtn: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B6B',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  filterBtn: {
    padding: 4,
  },
  bannerSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  banner: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  bannerGradient: {
    padding: 20,
  },
  bannerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 12,
    fontWeight: '500',
  },
  bannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    gap: 6,
  },
  bannerButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  bannerImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  seeAll: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '600',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  categoryCard: {
    width: (screenWidth - 56) / 3,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  categoryIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    overflow: 'hidden',
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  flashSaleSection: {
    backgroundColor: '#FFF8E1',
    paddingVertical: 16,
    marginTop: 16,
  },
  flashSaleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timerContainer: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  timerText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  flashSaleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  horizontalList: {
    paddingRight: 16,
  },
  horizontalItem: {
    width: 160,
    marginRight: 12,
  },
  offersList: {
    paddingRight: 16,
    marginTop: 12,
  },
  offerCard: {
    width: 280,
    height: 120,
    borderRadius: 16,
    marginRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    overflow: 'hidden',
  },
  offerContent: {
    flex: 1,
  },
  offerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginBottom: 4,
  },
  offerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  offerImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
});
