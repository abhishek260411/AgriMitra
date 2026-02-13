import { collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { withRetry } from './errorHandler';
import { db } from './firebase';

export interface OrderData {
  productId: string;
  quantity: number;
  userId: string;
  paymentId: string;
  totalAmount: number;
  status?: string;
}

export const placeOrder = async (orderData: OrderData) => {
  if (!db) throw new Error('Database not initialized');
  const productRef = doc(db, 'products', orderData.productId);
  const orderRef = doc(collection(db, 'orders'));

  return withRetry(async () => {
    await runTransaction(db!, async (transaction) => {
      // 1. Verify stock
      const productDoc = await transaction.get(productRef);
      if (!productDoc.exists()) {
        throw new Error('Product not found');
      }

      const product = productDoc.data();
      if (product.stock < orderData.quantity) {
        throw new Error('Insufficient stock');
      }

      // 2. Update stock
      transaction.update(productRef, {
        stock: product.stock - orderData.quantity,
        updatedAt: serverTimestamp()
      });

      // 3. Create order
      transaction.set(orderRef, {
        ...orderData,
        status: 'processing',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    });

    return { success: true, orderId: orderRef.id };
  });
};
