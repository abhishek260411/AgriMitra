import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc } from 'firebase/firestore';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useCart } from '../../src/contexts/CartContext';
import { db } from '../../src/lib/firebase';
import { Category, isValidCategory, Product } from '../../src/types';
import { formatPrice } from '../../src/utils/format';



const resolveImageUrl = (data: Record<string, any>): string | undefined => {
  const candidates: Array<unknown> = [
    data?.imageUrl,
    data?.imageURL,
    data?.image,
    data?.photo,
    Array.isArray(data?.images) ? data.images[0] : undefined,
    Array.isArray(data?.imageUrls) ? data.imageUrls[0] : undefined,
    Array.isArray(data?.photos) ? data.photos[0] : undefined,
    typeof data?.media === 'object' && data?.media !== null ? (Array.isArray((data.media as any).images) ? (data.media as any).images[0] : (data.media as any).coverUrl) : undefined,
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

const parseNumericValue = (value: unknown): number | null => {
  if (value === undefined || value === null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const normalized = value.trim().replace(/[^\d.,-]/g, '');
    if (!normalized) return null;
    const sanitized = normalized.includes(',') && normalized.indexOf(',') > normalized.indexOf('.')
      ? normalized.replace(/\./g, '').replace(/,/g, '.')
      : normalized.replace(/,/g, '');
    const parsed = parseFloat(sanitized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const extractNumericField = (source: Record<string, any>, keys: string[], fallback: number = 0): number => {
  for (const key of keys) {
    const parsed = parseNumericValue(source?.[key]);
    if (parsed !== null) return parsed;
  }
  return fallback;
};

const resolveLocation = (input: unknown): string => {
  if (!input) return '';
  if (typeof input === 'string') return input.trim();
  return String(input).trim();
};

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState('');
  const confirmationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (confirmationTimeoutRef.current) {
        clearTimeout(confirmationTimeoutRef.current);
        confirmationTimeoutRef.current = null;
      }
    };
  }, []);

  const loadProduct = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setError(null);

      if (!db) {
        throw new Error('Firestore is not initialized');
      }

      const productDoc = await getDoc(doc(db, 'products', id));

      if (!productDoc.exists()) {
        throw new Error('Product not found');
      }

      const productData = productDoc.data() as Omit<Product, 'id'> & Record<string, any>;

      const rawCategory = (productData as Record<string, any>).category;
      let resolvedCategory: Category = 'crops';

      if (typeof rawCategory === 'string') {
        const candidate = rawCategory.toLowerCase();
        if (isValidCategory(candidate)) resolvedCategory = candidate;
      }

      const resolvedTitle = productData.title || productData.name || 'Unnamed Product';

      const price = extractNumericField(productData, ['price', 'cost', 'amount', 'sellingPrice', 'mrp']);
      const originalPrice = extractNumericField(productData, ['originalPrice', 'mrp', 'marketPrice']);
      const stock = extractNumericField(productData, ['stock', 'quantity', 'available']);

      const resolvedImageUrl = resolveImageUrl(productData);

      setProduct({
        id: productDoc.id,
        ...productData,
        title: resolvedTitle,
        imageUrl: resolvedImageUrl || 'https://via.placeholder.com/300',
        vendorName: productData.vendorName || productData.farmer || 'Unknown Vendor',
        location: resolveLocation(productData.location || productData.address),
        stock,
        price,
        originalPrice: originalPrice > price ? originalPrice : undefined,
        unit: productData.unit || 'kg',
        category: resolvedCategory,
        rating: productData.rating || 4.5,
      });

    } catch (err) {
      console.error('Error loading product:', err);
      setError('Failed to load product. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleAddToCart = async () => {
    if (!product) return;

    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }

      const resolvedPrice = Number.isFinite(product.price) ? Number(product.price) : 0;

      if (resolvedPrice <= 0) {
        Alert.alert('Unavailable', 'This product does not have a valid price yet.');
        return;
      }

      await addItem({
        id: product.id,
        title: product.title,
        price: resolvedPrice,
        unit: product.unit,
        imageUrl: product.imageUrl || '',
        category: product.category,
        vendorName: product.vendorName,
        quantity,
      });

      const message = `${quantity} ${quantity > 1 ? 'items' : 'item'} added to cart`;
      setConfirmationMessage(message);
      setShowConfirmation(true);

      if (confirmationTimeoutRef.current) clearTimeout(confirmationTimeoutRef.current);

      confirmationTimeoutRef.current = setTimeout(() => {
        setShowConfirmation(false);
        confirmationTimeoutRef.current = null;
      }, 2200);

    } catch (err) {
      console.error('Error adding to cart:', err);
      Alert.alert('Error', 'Failed to add item to cart.');
    }
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      await Share.share({
        message: `Check out ${product.title} on AgriConnect!`,
        title: product.title,
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= (product?.stock || 10)) {
      setQuantity(newQuantity);
      if (Platform.OS !== 'web') Haptics.selectionAsync();
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2E7D32" />
        <Text style={styles.loadingText}>Loading details...</Text>
      </View>
    );
  }

  if (error || !product) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="error-outline" size={50} color="#FF6B6B" />
        <Text style={styles.errorText}>{error || 'Product not found'}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadProduct}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backButtonSimple} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isOutOfStock = product.stock <= 0;
  const discountAmount = product.originalPrice ? product.originalPrice - product.price : 0;
  const discountPercentage = product.originalPrice
    ? Math.round((discountAmount / product.originalPrice) * 100)
    : 0;

  return (
    <View style={styles.container}>
      {showConfirmation && (
        <View style={styles.confirmationOverlay} pointerEvents="none">
          <View style={styles.confirmationToast}>
            <Ionicons name="checkmark-circle" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.confirmationText}>{confirmationMessage}</Text>
          </View>
        </View>
      )}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Image Section */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: product.imageUrl }} style={styles.productImage} resizeMode="cover" />
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.iconButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={24} color="#333" />
            </TouchableOpacity>
            <View style={styles.rightIcons}>
              <TouchableOpacity style={styles.iconButton} onPress={handleShare}>
                <Ionicons name="share-social-outline" size={24} color="#333" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconButton}>
                <Ionicons name="heart-outline" size={24} color="#333" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Product Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{product.title}</Text>
            {discountPercentage > 0 && (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>{discountPercentage}% OFF</Text>
              </View>
            )}
          </View>

          <View style={styles.ratingRow}>
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingValue}>{product.rating?.toFixed(1) || '4.5'}</Text>
              <Ionicons name="star" size={14} color="#fff" />
            </View>
            <Text style={styles.ratingCount}>128 Ratings</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatPrice(product.price)}</Text>
            {product.originalPrice && (
              <Text style={styles.originalPrice}>{formatPrice(product.originalPrice)}</Text>
            )}
            <Text style={styles.unit}>/ {product.unit}</Text>
          </View>

          <Text style={[styles.stockStatus, isOutOfStock ? styles.outOfStock : styles.inStock]}>
            {isOutOfStock ? 'Currently Unavailable' : 'In Stock'}
          </Text>
        </View>

        {/* Vendor Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Sold By</Text>
          <View style={styles.vendorCard}>
            <View style={styles.vendorIcon}>
              <MaterialIcons name="storefront" size={24} color="#2E7D32" />
            </View>
            <View style={styles.vendorInfo}>
              <Text style={styles.vendorName}>{product.vendorName}</Text>
              <Text style={styles.vendorLocation}>{product.location || 'Verified Seller'}</Text>
            </View>
            <TouchableOpacity style={styles.contactBtn}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color="#2E7D32" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Product Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Product Details</Text>
          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>{product.category}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Unit</Text>
              <Text style={styles.detailValue}>{product.unit}</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Shelf Life</Text>
              <Text style={styles.detailValue}>3-4 Days</Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>Type</Text>
              <Text style={styles.detailValue}>Organic</Text>
            </View>
          </View>
        </View>

        {/* Description */}
        {product.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{product.description}</Text>
          </View>
        )}


        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Sticky Footer */}
      {!isOutOfStock && (
        <View style={styles.footer}>
          <View style={styles.quantityControl}>
            <TouchableOpacity
              style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
              onPress={() => handleQuantityChange(-1)}
              disabled={quantity <= 1}
            >
              <Ionicons name="remove" size={20} color={quantity <= 1 ? '#ccc' : '#333'} />
            </TouchableOpacity>
            <Text style={styles.qtyText}>{quantity}</Text>
            <TouchableOpacity
              style={[styles.qtyBtn, quantity >= product.stock && styles.qtyBtnDisabled]}
              onPress={() => handleQuantityChange(1)}
              disabled={quantity >= product.stock}
            >
              <Ionicons name="add" size={20} color={quantity >= product.stock ? '#ccc' : '#333'} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.addToCartBtn} onPress={handleAddToCart}>
            <View>
              <Text style={styles.addToCartText}>Add to Cart</Text>
              <Text style={styles.totalPrice}>{formatPrice(product.price * quantity)}</Text>
            </View>
            <Ionicons name="cart" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#333',
    marginVertical: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  backButtonSimple: {
    marginTop: 12,
    padding: 12,
  },
  backButtonText: {
    color: '#666',
  },
  imageContainer: {
    width: '100%',
    height: 300,
    backgroundColor: '#fff',
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  headerButtons: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  rightIcons: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    elevation: 2,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#333',
    flex: 1,
    marginRight: 8,
  },
  discountBadge: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  discountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2E7D32',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
    gap: 4,
  },
  ratingValue: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  ratingCount: {
    color: '#888',
    fontSize: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    color: '#2E7D32',
    marginRight: 8,
  },
  originalPrice: {
    fontSize: 16,
    color: '#999',
    textDecorationLine: 'line-through',
    marginRight: 4,
  },
  unit: {
    fontSize: 14,
    color: '#666',
  },
  stockStatus: {
    fontSize: 14,
    fontWeight: '500',
  },
  inStock: {
    color: '#2E7D32',
  },
  outOfStock: {
    color: '#FF6B6B',
  },
  section: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 8,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  seeAll: {
    color: '#2E7D32',
    fontWeight: '600',
    fontSize: 14,
  },
  vendorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 12,
  },
  vendorIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  vendorInfo: {
    flex: 1,
  },
  vendorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  vendorLocation: {
    fontSize: 12,
    color: '#666',
  },
  contactBtn: {
    padding: 8,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  detailItem: {
    width: '45%',
  },
  detailLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#555',
    lineHeight: 22,
  },
  similarList: {
    paddingRight: 16,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 16,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    alignItems: 'center',
    gap: 16,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 4,
  },
  qtyBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: '#fff',
    elevation: 1,
  },
  qtyBtnDisabled: {
    backgroundColor: '#F5F5F5',
    elevation: 0,
  },
  qtyText: {
    width: 32,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  addToCartBtn: {
    flex: 1,
    backgroundColor: '#2E7D32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addToCartText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  totalPrice: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 2,
  },
  confirmationOverlay: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 999,
  },
  confirmationToast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  confirmationText: {
    color: '#fff',
    fontWeight: '600',
  },
});
