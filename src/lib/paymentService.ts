export interface PaymentData {
  amount: number;
  currency: string;
  userId: string;
  items: Array<{
    id: string;
    title: string;
    price: number;
    quantity: number;
  }>;
  metadata?: Record<string, any>;
}

export const queuePayment = async (paymentData: PaymentData) => {
  // This is a mock implementation. In a real app, you would integrate with a payment processor here.
  console.log('Processing payment:', paymentData);
  
  // Simulate API call
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        success: true,
        paymentId: `pay_${Date.now()}`,
        amount: paymentData.amount,
        currency: paymentData.currency,
        status: 'succeeded',
      });
    }, 1000);
  });
};

export const processPayment = async (
  paymentData: Omit<PaymentData, 'amount' | 'currency' | 'userId'>,
  amount?: number,
  currency: string = 'INR',
  userId: string = 'anonymous'
) => {
  // Calculate amount from items if not provided
  const calculatedAmount = amount || paymentData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const completePaymentData: PaymentData = {
    ...paymentData,
    amount: calculatedAmount,
    currency,
    userId,
  };

  return queuePayment(completePaymentData);
};
