// Mock authentication for development without Firebase setup
import { PRODUCTS } from './seed';

export const mockAuth = {
  currentUser: null as any,
  onAuthStateChanged: (callback: (user: any) => void) => {
    // Check if user is already signed in
    if (mockAuth.currentUser) {
      setTimeout(() => callback(mockAuth.currentUser), 100);
    } else {
      // No user signed in initially
      setTimeout(() => callback(null), 100);
    }

    // Return unsubscribe function
    return () => { };
  },
  signInWithEmailAndPassword: async (email: string, password: string) => {
    // Mock successful login for test credentials
    if ((email === 'test@example.com' && password === 'password123') ||
      (email === 'abhispinjari0304@gmail.com' && password === 'admin123') ||
      (email && password.length >= 6)) {
      const user = {
        uid: email === 'abhispinjari0304@gmail.com' ? 'admin-user-id' : 'mock-user-id',
        email: email,
        displayName: email.split('@')[0],
      };
      mockAuth.currentUser = user;
      return { user };
    }
    throw new Error('Invalid credentials. Try: test@example.com / password123');
  },
  createUserWithEmailAndPassword: async (email: string, _password: string) => {
    // Mock successful signup
    return {
      user: {
        uid: 'mock-user-123',
        email,
        displayName: email.split('@')[0],
      }
    };
  },
  signOut: async () => {
    // Mock sign out
    return Promise.resolve();
  },
  updateProfile: async (_user: any, _profile: any) => {
    // Mock profile update
    return Promise.resolve();
  }
};

export const mockDb = {
  collection: (_name: string) => ({
    doc: (_id: string) => ({
      set: async (_data: any) => Promise.resolve(),
      get: async () => ({
        exists: () => true,
        data: () => ({ role: 'user' }),
        id: 'mock-doc-id'
      }),
      onSnapshot: (callback: (doc: any) => void) => {
        callback({
          exists: () => true,
          data: () => ({ role: 'user' }),
          id: 'mock-doc-id'
        });
        return () => { };
      }
    }),
    onSnapshot: (callback: (snapshot: any) => void) => {
      // Use the same products from Firebase seed data
      const mockProducts = PRODUCTS;
      console.log('🔥 Mock Firebase: Loading', mockProducts.length, 'products from Firebase seed data');

      setTimeout(() => {
        callback({
          size: mockProducts.length,
          forEach: (fn: (doc: any) => void) => {
            mockProducts.forEach(product => {
              fn({
                id: product.id,
                data: () => product
              });
            });
          }
        });
      }, 100);

      return () => { };
    }
  })
};
