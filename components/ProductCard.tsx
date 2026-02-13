import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatPrice } from '../src/utils/format';

export interface Product {
  id: string;
  title: string;
  price: number;
  originalPrice?: number; // For discount calculation
  unit: string;
  imageUrl?: string;
  category: string;
  vendorName?: string;
  location?: string;
  rating?: number;
  stock: number;
  isFavorite?: boolean;
}

interface ProductCardProps {
  item: Product;
  onPress: () => void;
  onAddToCart: () => void;
  onToggleFavorite?: () => void;
  isAdding?: boolean;
}

const ProductCard = memo(({ item, onPress, onAddToCart, onToggleFavorite, isAdding = false }: ProductCardProps) => {

  const discountPercentage = item.originalPrice && item.originalPrice > item.price
    ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
    : 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed
      ]}
    >
      {/* Image Section */}
      <View style={styles.imageContainer}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <MaterialIcons name="image" size={40} color="#ccc" />
          </View>
        )}

        {/* Discount Badge */}
        {discountPercentage > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discountPercentage}% OFF</Text>
          </View>
        )}

        {/* Favorite Button */}
        <Pressable
          style={styles.favoriteButton}
          onPress={(e) => {
            e.stopPropagation();
            onToggleFavorite?.();
          }}
        >
          <Ionicons
            name={item.isFavorite ? "heart" : "heart-outline"}
            size={18}
            color={item.isFavorite ? "#FF6B6B" : "#666"}
          />
        </Pressable>
      </View>

      {/* Content Section */}
      <View style={styles.content}>
        {/* Vendor/Location (Optional - for 'detailed' feel) */}
        {(item.vendorName || item.location) && (
          <Text style={styles.vendorText} numberOfLines={1}>
            {item.vendorName || item.location}
          </Text>
        )}

        {/* Title */}
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Rating */}
        <View style={styles.ratingContainer}>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name={star <= (item.rating || 0) ? "star" : "star-outline"}
                size={12}
                color="#FFD700"
              />
            ))}
          </View>
          {item.rating ? (
            <Text style={styles.ratingText}>({item.rating.toFixed(1)})</Text>
          ) : null}
        </View>

        {/* Price & Add Button Row */}
        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(item.price)}</Text>
              {item.originalPrice && item.originalPrice > item.price && (
                <Text style={styles.originalPrice}>{formatPrice(item.originalPrice)}</Text>
              )}
            </View>
            <Text style={styles.unit}>/{item.unit}</Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              if (item.stock > 0 && !isAdding) {
                onAddToCart();
              }
            }}
            style={({ pressed }) => [
              styles.addButton,
              item.stock <= 0 && styles.disabledButton,
              pressed && styles.addButtonPressed
            ]}
            disabled={item.stock <= 0 || isAdding}
          >
            {isAdding ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={[styles.addButtonText, item.stock <= 0 && styles.disabledButtonText]}>
                {item.stock > 0 ? 'ADD' : 'OUT'}
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#f0f0f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    width: '48%', // Fits 2 in a row with gap
    minHeight: 280, // Ensure all content is visible
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  imageContainer: {
    height: 140,
    backgroundColor: '#f8f9fa',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#fff',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  content: {
    padding: 10,
  },
  vendorText: {
    fontSize: 10,
    color: '#888',
    marginBottom: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
    height: 36, // Fixed height for 2 lines
    lineHeight: 18,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  stars: {
    flexDirection: 'row',
    marginRight: 4,
  },
  ratingText: {
    fontSize: 10,
    color: '#888',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceContainer: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2E7D32',
    marginRight: 4,
  },
  originalPrice: {
    fontSize: 11,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  unit: {
    fontSize: 11,
    color: '#888',
  },
  addButton: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    backgroundColor: '#1B5E20',
  },
  disabledButton: {
    backgroundColor: '#f0f0f0',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledButtonText: {
    color: '#999',
  },
});

export default ProductCard;
