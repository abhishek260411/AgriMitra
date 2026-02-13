import { useAuth } from '@/contexts/AuthContext';
import Ionicons from '@expo/vector-icons/Ionicons';
import { db } from '@lib/firebase';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { width: screenWidth } = Dimensions.get('window');
const isSmallScreen = screenWidth < 375;

type OrderItem = {
  id: string;
  title: string;
  price: number;
  unit: string;
  quantity: number;
  imageUrl: string;
  vendorName: string;
  category: string;
};

type Order = {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  orderDate: string;
  deliveryDate?: string;
  deliveryAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
  paymentMethod: string;
  notes?: string;
};

const statusColors = {
  pending: ['#FFC107', '#FF9800'],
  confirmed: ['#2196F3', '#03A9F4'],
  preparing: ['#FF6B6B', '#FF8E8E'],
  ready: ['#4CAF50', '#66BB6A'],
  delivered: ['#4CAF50', '#81C784'],
  cancelled: ['#F44336', '#EF5350'],
};

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!orderId || !user) {
      setLoading(false);
      return;
    }

    const fetchOrder = async () => {
      try {
        if (!db) throw new Error('Database not initialized');
        const docRef = doc(db, 'orders', orderId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const orderData = docSnap.data() as Order;
          // Check if user owns this order
          if (orderData.userId === user.uid) {
            setOrder({ ...orderData, id: docSnap.id });
          } else {
            console.log('Unauthorized access to order');
          }
        }
      } catch (error) {
        console.error('Error fetching order:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId, user]);

  const updateOrderStatus = async (newStatus: Order['status']) => {
    if (!order || updating) return;

    try {
      setUpdating(true);
      if (!db) throw new Error('Database not initialized');
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status: newStatus,
        ...(newStatus === 'delivered' && { deliveryDate: new Date().toISOString() }),
      });

      setOrder({ ...order, status: newStatus });
      Alert.alert('Success', `Order status updated to ${newStatus}`);
    } catch (error) {
      console.error('Error updating order:', error);
      Alert.alert('Error', 'Failed to update order status');
    } finally {
      setUpdating(false);
    }
  };

  const getStatusActions = () => {
    if (!order) return [];

    const actions = [];
    const isAdmin = user?.email === 'abhispinjari0304@gmail.com';

    switch (order.status) {
      case 'pending':
        if (isAdmin) {
          actions.push({
            label: 'Confirm Order',
            status: 'confirmed' as const,
            color: '#2196F3',
          });
        }
        actions.push({
          label: 'Cancel Order',
          status: 'cancelled' as const,
          color: '#F44336',
        });
        break;
      case 'confirmed':
        if (isAdmin) {
          actions.push({
            label: 'Start Preparing',
            status: 'preparing' as const,
            color: '#FF6B6B',
          });
        }
        break;
      case 'preparing':
        if (isAdmin) {
          actions.push({
            label: 'Mark as Ready',
            status: 'ready' as const,
            color: '#4CAF50',
          });
        }
        break;
      case 'ready':
        if (isAdmin) {
          actions.push({
            label: 'Mark as Delivered',
            status: 'delivered' as const,
            color: '#4CAF50',
          });
        }
        break;
    }

    return actions;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusDisplayName = (status: Order['status']) => {
    const statusNames = {
      pending: 'Pending Confirmation',
      confirmed: 'Order Confirmed',
      preparing: 'Being Prepared',
      ready: 'Ready for Delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    };
    return statusNames[status];
  };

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
            <Text style={styles.headerTitle}>📦 Order Details</Text>
            <Text style={styles.headerSubtitle}>Loading order information...</Text>
          </View>
        </LinearGradient>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading order details...</Text>
        </View>
      </View>
    );
  }

  // Order not found or unauthorized
  if (!order) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#4CAF50', '#66BB6A', '#81C784']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.header}>
            <Text style={styles.headerTitle}>📦 Order Details</Text>
            <Text style={styles.headerSubtitle}>Order Not Found</Text>
          </View>
        </LinearGradient>
        <View style={styles.errorContainer}>
          <Ionicons name="document-text-outline" size={64} color="#81C784" />
          <Text style={styles.errorTitle}>Order not found</Text>
          <Text style={styles.errorText}>
            The order you're looking for doesn't exist or you don't have permission to view it.
          </Text>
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

  const statusActions = getStatusActions();
  const statusColorsArray = statusColors[order.status] as [string, string];

  return (
    <View style={styles.container}>
      {/* Order Header */}
      <LinearGradient
        colors={statusColorsArray}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>📦 Order #{order.id.slice(-8).toUpperCase()}</Text>
          <Text style={styles.headerSubtitle}>{getStatusDisplayName(order.status)}</Text>
          <Text style={styles.headerDate}>Ordered on {formatDate(order.orderDate)}</Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        {/* Status Actions */}
        {statusActions.length > 0 && (
          <View style={styles.actionsContainer}>
            <Text style={styles.actionsTitle}>Actions</Text>
            <View style={styles.actionsGrid}>
              {statusActions.map((action) => (
                <TouchableOpacity
                  key={action.status}
                  style={[styles.actionButton, { backgroundColor: action.color }]}
                  onPress={() => updateOrderStatus(action.status)}
                  disabled={updating}
                >
                  <Text style={styles.actionButtonText}>
                    {updating ? 'Updating...' : action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Order Items */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Order Items ({order.items.length})</Text>
          <FlatList
            data={order.items}
            scrollEnabled={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.itemCard}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle} numberOfLines={2}>{item.title}</Text>
                  <Text style={styles.itemVendor}>👨‍🌾 {item.vendorName}</Text>
                  <Text style={styles.itemCategory}>🏷️ {item.category}</Text>
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemPrice}>₹{item.price.toFixed(2)}/{item.unit}</Text>
                  <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
                  <Text style={styles.itemTotal}>₹{(item.price * item.quantity).toFixed(2)}</Text>
                </View>
              </View>
            )}
          />
        </View>

        {/* Delivery Information */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Delivery Information</Text>

          <View style={styles.infoCard}>
            <Ionicons name="location-outline" size={20} color="#4CAF50" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Delivery Address</Text>
              <Text style={styles.infoValue}>
                {order.deliveryAddress.street}, {order.deliveryAddress.city}
              </Text>
              <Text style={styles.infoValue}>
                {order.deliveryAddress.state} - {order.deliveryAddress.zipCode}
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <Ionicons name="card-outline" size={20} color="#4CAF50" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Payment Method</Text>
              <Text style={styles.infoValue}>{order.paymentMethod}</Text>
            </View>
          </View>

          {order.deliveryDate && (
            <View style={styles.infoCard}>
              <Ionicons name="checkmark-done-circle-outline" size={20} color="#4CAF50" />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Delivered On</Text>
                <Text style={styles.infoValue}>{formatDate(order.deliveryDate)}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Order Summary */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Order Summary</Text>

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>₹{(order.total * 0.9).toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>₹{(order.total * 0.1).toFixed(2)}</Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text style={styles.summaryLabelTotal}>Total</Text>
              <Text style={styles.summaryValueTotal}>₹{order.total.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Notes */}
        {order.notes && (
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>Special Notes</Text>
            <View style={styles.notesCard}>
              <Text style={styles.notesText}>{order.notes}</Text>
            </View>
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
    fontSize: isSmallScreen ? 20 : 24,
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
    color: 'rgba(255,255,255,0.95)',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
  },
  headerDate: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    fontWeight: '500',
  },
  scrollContainer: {
    flex: 1,
  },
  actionsContainer: {
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  actionsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    textAlign: 'center',
    fontSize: 14,
  },
  sectionContainer: {
    paddingHorizontal: isSmallScreen ? 16 : 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 16,
  },
  itemCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  itemVendor: {
    fontSize: 12,
    color: '#4CAF50',
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: 12,
    color: '#666',
  },
  itemDetails: {
    alignItems: 'flex-end',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  itemQuantity: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2E7D32',
    marginTop: 4,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    lineHeight: 20,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginTop: 8,
    paddingTop: 16,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  summaryLabelTotal: {
    fontSize: 16,
    color: '#333',
    fontWeight: '700',
  },
  summaryValue: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  summaryValueTotal: {
    fontSize: 18,
    color: '#4CAF50',
    fontWeight: '700',
  },
  notesCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  notesText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
    fontStyle: 'italic',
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
