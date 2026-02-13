import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { addDoc, collection, doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import * as React from 'react';
import { withRetry } from '../lib/errorHandler';
import { db } from '../lib/firebase';
import { queueOperation } from '../lib/offlineManager';
import { PaymentData, queuePayment } from '../lib/paymentService';
import { useAuth } from './AuthContext';
const { createContext, useContext, useReducer, useEffect, useState, useCallback } = React;
type ReactNode = React.ReactNode;

export type CartItem = {
  id: string;
  title: string;
  price: number;
  unit: string;
  quantity: number;
  imageUrl: string;
  category: string;
  vendorName?: string;
  location?: string;
  stock?: number;
  maxPerOrder?: number;
};

type CartState = {
  items: CartItem[];
  total: number;
  itemCount: number;
};

type CartAction =
  | {
    type: 'ADD_ITEM'; payload: Omit<CartItem, 'quantity' | 'stock' | 'maxPerOrder'> & {
      quantity?: number;
      stock?: number;
      maxPerOrder?: number;
    }
  }
  | { type: 'REMOVE_ITEM'; payload: { id: string } }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'UPDATE_STOCK'; payload: { id: string; stock: number } }
  | { type: 'CLEAR_CART' }
  | { type: 'SYNC_CART'; payload: CartItem[] };

const parseNumericValue = (value: unknown): number | null => {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().replace(/[^\d.,-]/g, '');

    if (!normalized) {
      return null;
    }

    const sanitized = normalized.includes(',') && normalized.indexOf(',') > normalized.indexOf('.')
      ? normalized.replace(/\./g, '').replace(/,/g, '.')
      : normalized.replace(/,/g, '');

    const parsed = parseFloat(sanitized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      const parsedEntry = parseNumericValue(entry);
      if (parsedEntry !== null) {
        return parsedEntry;
      }
    }
    return null;
  }

  if (typeof value === 'object') {
    const visited = new Set<any>();
    const stack: unknown[] = [value];

    while (stack.length) {
      const current = stack.pop();

      if (!current || visited.has(current)) {
        continue;
      }

      visited.add(current);

      if (typeof current === 'number' || typeof current === 'string') {
        const parsedCurrent = parseNumericValue(current);
        if (parsedCurrent !== null) {
          return parsedCurrent;
        }
      }

      if (Array.isArray(current)) {
        stack.push(...current);
        continue;
      }

      if (typeof current === 'object') {
        stack.push(...Object.values(current as Record<string, unknown>));
      }
    }
  }

  return null;
};

const extractNumericField = (source: Record<string, any>, keys: string[], fallback: number = 0): number => {
  for (const key of keys) {
    const parsed = parseNumericValue(source?.[key]);
    if (parsed !== null) {
      return parsed;
    }
  }

  return fallback;
};

const initialState: CartState = {
  items: [],
  total: 0,
  itemCount: 0,
};

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'SYNC_CART': {
      const items = action.payload
        .map((item) => {
          const normalizedPrice = typeof item.price === 'number'
            ? item.price
            : parseNumericValue(item.price);
          const numericQuantity = typeof item.quantity === 'number' && Number.isFinite(item.quantity)
            ? item.quantity
            : parseNumericValue(item.quantity);
          const normalizedQuantity = numericQuantity && numericQuantity > 0
            ? Math.max(1, Math.floor(numericQuantity))
            : 1;

          return {
            ...item,
            price: normalizedPrice ?? 0,
            quantity: normalizedQuantity,
          };
        })
        .filter((item) => Boolean(item.id && item.title) && item.price > 0 && item.quantity > 0);

      const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const itemCount = items.reduce((count, item) => count + item.quantity, 0);

      return {
        ...state,
        items,
        total,
        itemCount
      };
    }

    case 'UPDATE_STOCK': {
      const { id, stock } = action.payload;
      const newItems = state.items.map(item =>
        item.id === id ? { ...item, stock } : item
      );

      return {
        ...state,
        items: newItems
      };
    }

    case 'ADD_ITEM': {
      const { quantity = 1, ...item } = action.payload;
      const existingItem = state.items.find(i => i.id === item.id);

      let newItems: CartItem[];
      if (existingItem) {
        newItems = state.items.map(i =>
          i.id === item.id
            ? {
              ...i,
              quantity: i.quantity + quantity,
              stock: item.stock !== undefined ? item.stock : i.stock,
              maxPerOrder: item.maxPerOrder !== undefined ? item.maxPerOrder : i.maxPerOrder
            }
            : i
        );
      } else {
        newItems = [...state.items, { ...item, quantity }];
      }

      const total = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const itemCount = newItems.reduce((sum, item) => sum + item.quantity, 0);

      return {
        items: newItems,
        total,
        itemCount,
      };
    }

    case 'REMOVE_ITEM': {
      const newItems = state.items.filter(item => item.id !== action.payload.id);
      const total = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const itemCount = newItems.reduce((sum, item) => sum + item.quantity, 0);

      return {
        items: newItems,
        total,
        itemCount,
      };
    }

    case 'UPDATE_QUANTITY': {
      const { id, quantity } = action.payload;
      const newItems = state.items
        .map(item =>
          item.id === id
            ? { ...item, quantity }
            : item
        )
        .filter(item => item.quantity > 0);

      return {
        items: newItems,
        total: newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0),
        itemCount: newItems.reduce((count, item) => count + item.quantity, 0),
      };
    }

    case 'CLEAR_CART':
      return initialState;

    default:
      return state;
  }
}

type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

type OrderItem = {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  unit: string;
  imageUrl: string;
  vendorName?: string;
};

type Order = {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentId?: string;
  shippingAddress?: any;
  createdAt: any;
  updatedAt: any;
};

type CartContextType = {
  // Cart state
  state: CartState;
  isOnline: boolean;
  isSyncing: boolean;

  // Cart actions
  addItem: (item: Omit<CartItem, 'quantity' | 'stock' | 'maxPerOrder'> & {
    quantity?: number;
  }) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;

  // Order actions
  placeOrder: (paymentMethod: any, shippingAddress?: any) => Promise<{ orderId: string; paymentId?: string }>;
  getOrderStatus: (orderId: string) => Promise<Order>;
  cancelOrder: (orderId: string) => Promise<void>;

  // Payment actions
  processPayment: (paymentData: Omit<PaymentData, 'amount' | 'currency' | 'userId'>) => Promise<any>;

  // Offline queue
  retryFailedOperations: () => Promise<void>;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

// Key for persisted cart storage
const CART_STORAGE_KEY = 'agrimitra_cart';

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const { user } = useAuth();

  // Load cart from AsyncStorage on initial load
  useEffect(() => {
    const loadCart = async () => {
      try {
        const savedCart = await AsyncStorage.getItem(CART_STORAGE_KEY);
        if (savedCart) {
          const parsedCart = JSON.parse(savedCart) as CartItem[];
          dispatch({ type: 'SYNC_CART', payload: parsedCart });
        }
      } catch (error) {
        console.error('Failed to load cart from AsyncStorage', error);
      }
    };

    loadCart();
  }, []);

  // Set up network status listener
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const wasOffline = !isOnline;
      const isNowOnline = state.isConnected ?? false;
      setIsOnline(isNowOnline);

      // If we just came back online, sync the cart
      if (isNowOnline && wasOffline) {
        syncCartWithServer();
      }
    });

    // Initial network state check
    NetInfo.fetch().then(state => {
      const isConnected = state.isConnected ?? false;
      setIsOnline(isConnected);
      if (isConnected) {
        syncCartWithServer();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [isOnline]);

  // Save cart to AsyncStorage when it changes
  useEffect(() => {
    const saveCart = async () => {
      try {
        if (state.items.length > 0) {
          const serializedItems = state.items.map((item) => ({
            ...item,
            price: Number.isFinite(item.price) ? item.price : 0
          }));

          await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(serializedItems));
        } else {
          await AsyncStorage.removeItem(CART_STORAGE_KEY);
        }
      } catch (error) {
        console.error('Failed to save cart to AsyncStorage', error);
      }
    };

    saveCart();
  }, [state.items]);

  // Sync cart with server when online
  useEffect(() => {
    if (isOnline && state.items.length > 0 && !isSyncing) {
      syncCartWithServer();
    }
  }, [isOnline, state.items.length]);

  const syncCartWithServer = async () => {
    if (isSyncing) return;

    setIsSyncing(true);
    try {
      // Here you would typically sync the cart with your backend
      // For now, we'll just update the stock information
      const updatedItems = await Promise.all(
        state.items.map(async (item) => {
          try {
            const productDoc = await withRetry(async () => {
              if (!db) throw new Error('Database not initialized');
              const docRef = doc(db!, 'products', item.id);
              const docSnap = await getDoc(docRef);
              return docSnap;
            });

            if (productDoc.exists()) {
              const productData = productDoc.data() as CartItem & Record<string, any>;
              const price = extractNumericField(productData, [
                'price',
                'cost',
                'amount',
                'sellingPrice',
                'selling_price',
                'salePrice',
                'sale_price',
                'pricePerKg',
                'price_per_kg',
                'pricePerUnit',
                'price_per_unit',
                'mrp',
                'marketPrice',
                'market_price',
                'sp',
                'dp',
                'pricing'
              ], item.price);

              return {
                ...item,
                stock: typeof productData.stock === 'number' ? productData.stock : item.stock,
                price,
                maxPerOrder: productData.maxPerOrder
              };
            }
            return item;
          } catch (error) {
            console.error(`Failed to sync product ${item.id}:`, error);
            return item;
          }
        })
      );

      dispatch({ type: 'SYNC_CART', payload: updatedItems });
    } catch (error) {
      console.error('Failed to sync cart with server:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const addItem = async (item: Omit<CartItem, 'quantity' | 'stock' | 'maxPerOrder'> & {
    quantity?: number;
  }) => {
    try {
      // Check stock before adding to cart
      const productDoc = await withRetry(async () => {
        if (!db) throw new Error('Database not initialized');
        const docRef = doc(db!, 'products', item.id);
        const docSnap = await getDoc(docRef);
        return docSnap;
      });

      if (!productDoc.exists()) {
        throw new Error('Product not found');
      }

      const productData = productDoc.data() as CartItem & Record<string, any>;
      const requestedQuantity = item.quantity || 1;

      const resolvedPrice = extractNumericField(productData, [
        'price',
        'cost',
        'amount',
        'sellingPrice',
        'selling_price',
        'salePrice',
        'sale_price',
        'pricePerKg',
        'price_per_kg',
        'pricePerUnit',
        'price_per_unit',
        'mrp',
        'marketPrice',
        'market_price',
        'sp',
        'dp',
        'pricing'
      ], item.price);

      if (productData.stock !== null && typeof productData.stock === 'number' && productData.stock < requestedQuantity) {
        throw new Error(`Not enough stock. Only ${productData.stock} available.`);
      }

      if (productData.maxPerOrder && requestedQuantity > productData.maxPerOrder) {
        throw new Error(`Maximum ${productData.maxPerOrder} items per order`);
      }

      // If we're online, update the stock immediately
      if (isOnline) {
        if (!db) throw new Error('Database not initialized');
        await withRetry(() =>
          runTransaction(db!, async (transaction) => {
            const freshDoc = await transaction.get(doc(db!, 'products', item.id));
            if (!freshDoc.exists()) throw new Error('Product not found');

            const freshData = freshDoc.data();
            if (freshData.stock < requestedQuantity) {
              throw new Error(`Only ${freshData.stock} items available`);
            }

            transaction.update(doc(db!, 'products', item.id), {
              stock: freshData.stock - requestedQuantity
            });
          })
        );
      }

      // Add to local cart
      dispatch({
        type: 'ADD_ITEM',
        payload: {
          ...item,
          price: resolvedPrice,
          stock: typeof productData.stock === 'number'
            ? productData.stock - requestedQuantity
            : undefined,
          maxPerOrder: productData.maxPerOrder
        }
      });

    } catch (error) {
      console.error('Failed to add item to cart:', error);
      throw error;
    }
  };

  const removeItem = async (id: string) => {
    const item = state.items.find(item => item.id === id);
    if (!item) return;

    try {
      if (isOnline) {
        // Return stock if online
        if (!db) throw new Error('Database not initialized');
        await withRetry(() =>
          runTransaction(db!, async (transaction) => {
            const productRef = doc(db!, 'products', id);
            const productDoc = await transaction.get(productRef);

            if (productDoc.exists()) {
              const productData = productDoc.data();
              transaction.update(productRef, {
                stock: (productData.stock || 0) + item.quantity
              });
            }
          })
        );
      }

      dispatch({ type: 'REMOVE_ITEM', payload: { id } });
    } catch (error) {
      console.error('Failed to remove item:', error);
      // Still remove from cart even if stock update fails
      dispatch({ type: 'REMOVE_ITEM', payload: { id } });
    }
  };

  const updateQuantity = async (id: string, newQuantity: number) => {
    if (newQuantity < 1) {
      dispatch({ type: 'REMOVE_ITEM', payload: { id } });
      return;
    }

    try {
      const item = state.items.find(item => item.id === id);
      if (!item) throw new Error('Item not found in cart');

      const quantityDiff = newQuantity - item.quantity;
      if (quantityDiff === 0) return; // No change

      if (isOnline) {
        // Check stock if increasing quantity
        if (quantityDiff > 0 && item.stock !== undefined) {
          if (item.stock < quantityDiff) {
            throw new Error(`Only ${item.stock} more items available`);
          }

          await withRetry(() => {
            if (!db) throw new Error('Database not initialized');
            return runTransaction(db!, async (transaction) => {
              const productRef = doc(db!, 'products', id);
              const productDoc = await transaction.get(productRef);

              if (!productDoc.exists()) {
                throw new Error('Product not found');
              }

              const productData = productDoc.data();
              if (productData.stock < quantityDiff) {
                throw new Error(`Only ${productData.stock} more items available`);
              }

              transaction.update(productRef, {
                stock: productData.stock - quantityDiff
              });
            })
          });
        }
      }

      dispatch({
        type: 'UPDATE_QUANTITY',
        payload: {
          id,
          quantity: newQuantity
        }
      });

    } catch (error) {
      console.error('Failed to update quantity:', error);
      throw error;
    }
  };

  const clearCart = useCallback(async () => {
    try {
      if (isOnline && user) {
        // Return all items to stock
        await Promise.all(
          state.items.map(item =>
            withRetry(() => {
              if (!db) throw new Error('Database not initialized');
              return runTransaction(db!, async (transaction) => {
                const productRef = doc(db!, 'products', item.id);
                const productDoc = await transaction.get(productRef);

                if (productDoc.exists()) {
                  const productData = productDoc.data();
                  transaction.update(productRef, {
                    stock: (productData.stock || 0) + item.quantity
                  });
                }
              })
            })
          )
        );
      }

      dispatch({ type: 'CLEAR_CART' });
      await AsyncStorage.removeItem(CART_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear cart:', error);
      throw error;
    }
  }, [isOnline, user, state.items]);

  // Process payment using the payment service
  const processPayment = useCallback(async (
    paymentData: Omit<PaymentData, 'amount' | 'currency' | 'userId'>,
    amount?: number,
    currency: string = 'INR',
    userId: string = 'anonymous'
  ) => {
    if (!user) {
      throw new Error('User must be logged in to process payment');
    }

    const total = state.items.reduce((sum: number, item: CartItem) => {
      return sum + (item.price * item.quantity);
    }, 0);

    // Prepare payment data according to PaymentData interface
    const paymentRequest: PaymentData = {
      amount: amount || total,
      currency: currency,
      userId: userId || user.uid,
      items: state.items.map((item: CartItem) => ({
        id: item.id,
        title: item.title,
        price: item.price,
        quantity: item.quantity
      })),
      metadata: {
        ...paymentData.metadata
      }
    };

    // Process payment using the payment service
    return queuePayment(paymentRequest);
  }, [state.items, user]);

  // Place a new order
  const placeOrder = useCallback(async (paymentMethod: { type: string; details?: any }, shippingAddress?: any) => {
    if (!user) {
      throw new Error('User must be logged in to place an order');
    }

    if (state.items.length === 0) {
      throw new Error('Cannot place an empty order');
    }

    const orderId = `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const orderItems: OrderItem[] = state.items.map((item: CartItem) => ({
      productId: item.id,
      title: item.title,
      price: item.price,
      quantity: item.quantity,
      unit: item.unit,
      imageUrl: item.imageUrl,
      vendorName: item.vendorName,
    }));

    const total = state.items.reduce((sum: number, item: CartItem) => sum + (item.price * item.quantity), 0);

    // Process payment
    let paymentId: string | undefined;
    try {
      const paymentResult = await processPayment(
        {
          items: state.items.map((item: CartItem) => ({
            id: item.id,
            title: item.title,
            price: item.price,
            quantity: item.quantity
          })),
          metadata: {
            paymentMethod: paymentMethod.type,
            paymentDetails: paymentMethod.details,
            orderId: `order_${Date.now()}`,
            ...(shippingAddress && { shippingAddress })
          }
        },
        total,
        'INR',
        user.uid
      );
      paymentId = (paymentResult as any)?.paymentId;
    } catch (error) {
      console.error('Payment processing failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown payment error';
      throw new Error(`Payment failed: ${errorMessage}`);
    }

    // Create order in Firestore
    const orderData = {
      id: orderId,
      userId: user.uid,
      items: orderItems,
      total,
      status: 'pending' as OrderStatus,
      paymentId,
      shippingAddress,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      if (isOnline) {
        if (!db) throw new Error('Database not initialized');
        await withRetry(() =>
          addDoc(collection(db!, 'orders'), orderData)
        );
      } else {
        // Queue the order for when we're back online
        await queueOperation(
          () => {
            if (!db) throw new Error('Database not initialized');
            return addDoc(collection(db!, 'orders'), orderData);
          },
          {
            collection: 'orders',
            id: orderId,
            type: 'CUSTOM',
            data: orderData
          }
        );
      }

      // Clear the cart after successful order
      await clearCart();

      return { orderId, paymentId };
    } catch (error) {
      console.error('Failed to create order:', error);
      throw new Error('Failed to create order. Please try again.');
    }
  }, [state.items, user, isOnline, processPayment, clearCart]);

  // Get order status
  const getOrderStatus = useCallback(async (orderId: string): Promise<Order> => {
    const orderDoc = await withRetry(async () => {
      if (!db) throw new Error('Database not initialized');
      const docRef = doc(db!, 'orders', orderId);
      const docSnap = await getDoc(docRef);
      return docSnap;
    });

    if (!orderDoc.exists()) {
      throw new Error('Order not found');
    }

    return { id: orderDoc.id, ...orderDoc.data() } as Order;
  }, []);

  // Cancel an order
  const cancelOrder = useCallback(async (orderId: string) => {
    const orderRef = doc(db!, 'orders', orderId);

    await withRetry(async () => {
      if (!db) throw new Error('Database not initialized');
      return await runTransaction(db!, async (transaction) => {
        const orderDoc = await transaction.get(orderRef);
        if (!orderDoc.exists()) {
          throw new Error('Order not found');
        }

        const order = orderDoc.data() as Order;

        // Only allow cancelling pending or processing orders
        if (!['pending', 'processing'].includes(order.status)) {
          throw new Error(`Cannot cancel order with status: ${order.status}`);
        }

        if (order.status === 'pending') {
          transaction.update(doc(db!, 'orders', orderId), {
            status: 'cancelled',
            updatedAt: serverTimestamp()
          });
        }

        // Return items to stock
        await Promise.all(
          order.items.map(item =>
            withRetry(() => {
              if (!db) throw new Error('Database not initialized');
              return runTransaction(db!, async (tx) => {
                const productRef = doc(db!, 'products', item.productId);
                const productDoc = await tx.get(productRef);

                if (productDoc.exists()) {
                  const productData = productDoc.data();
                  tx.update(productRef, {
                    stock: (productData.stock || 0) + item.quantity
                  });
                }
              });
            })
          )
        );
      });
    });
  }, [isOnline]);

  // Retry any failed operations
  const retryFailedOperations = useCallback(async () => {
    if (isOnline) {
      await queueOperation(() => Promise.resolve(), { type: 'CUSTOM', collection: 'retry' });
    }
  }, [isOnline]);

  const value = {
    // Cart state
    state,
    isOnline,
    isSyncing,

    // Cart actions
    addItem,
    removeItem,
    updateQuantity,
    clearCart,

    // Order actions
    placeOrder,
    getOrderStatus,
    cancelOrder,

    // Payment actions
    processPayment,

    // Offline queue
    retryFailedOperations,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
