export interface PaymentItem {
  id: string;
  title: string;
  price: number;
  quantity: number;
}

export interface PaymentData {
  amount: number;
  currency: string;
  userId: string;
  items: PaymentItem[];
  metadata?: Record<string, any>;
}

export declare const queuePayment: (paymentData: PaymentData) => Promise<{
  success: boolean;
  paymentId: string;
  amount: number;
  currency: string;
  status: string;
}>;

export declare const processPayment: (
  paymentData: Omit<PaymentData, 'amount' | 'currency' | 'userId'> & { 
    amount?: number; 
    currency?: string; 
    userId?: string; 
  }
) => Promise<any>;
