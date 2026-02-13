import NetInfo from '@react-native-community/netinfo';
import { initializeApp } from 'firebase/app';
import { deleteDoc, doc, enableIndexedDbPersistence, getFirestore, setDoc, updateDoc } from 'firebase/firestore';

// Initialize Firebase
const firebaseConfig = {
  // Your Firebase config will be merged from environment variables
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig, 'offline-manager');
const db = getFirestore(app);

// Enable offline persistence
enableIndexedDbPersistence(db).catch((err) => {
  if (err.code === 'failed-precondition') {
    console.warn('Offline persistence already enabled in another tab');
  } else if (err.code === 'unimplemented') {
    console.warn('Browser does not support offline persistence');
  }
});

// Queue for offline operations
const operationQueue: Array<{
  type: 'SET' | 'UPDATE' | 'DELETE' | 'CUSTOM';
  collection: string;
  id?: string;
  data?: any;
  customOperation?: () => Promise<any>;
  resolve: (value: any) => void;
  reject: (error: any) => void;
  retryCount: number;
  timestamp: number;
}> = [];

const MAX_RETRIES = 3;
const RETRY_DELAY = 5000; // 5 seconds

let isProcessing = false;
let isOnline = true;

// Network status listeners
NetInfo.addEventListener(state => {
  isOnline = state.isConnected ?? true;
  if (isOnline) {
    processQueue();
  }
});

/**
 * Queue an operation to be processed when online
 */
export const queueOperation = async <T>(
  operation: () => Promise<T>,
  options: {
    collection: string;
    id?: string;
    data?: any;
    type?: 'SET' | 'UPDATE' | 'DELETE' | 'CUSTOM';
  } = { collection: 'default' }
): Promise<T> => {
  return new Promise((resolve, reject) => {
    const operationEntry = {
      type: options.type || 'CUSTOM',
      collection: options.collection,
      id: options.id,
      data: options.data,
      customOperation: operation,
      resolve,
      reject,
      retryCount: 0,
      timestamp: Date.now(),
    };

    operationQueue.push(operationEntry);

    if (isOnline) {
      processQueue();
    }
  });
};

/**
 * Process the operation queue
 */
const processQueue = async () => {
  if (isProcessing || !isOnline || operationQueue.length === 0) {
    return;
  }

  isProcessing = true;
  const operation = operationQueue[0];

  try {
    let result;

    // Execute the operation based on its type
    switch (operation.type) {
      case 'SET':
        if (!operation.id) throw new Error('Document ID is required for SET operation');
        if (!db) throw new Error('Database not initialized');
        result = await setDoc(doc(db, operation.collection, operation.id), operation.data, { merge: true });
        break;

      case 'UPDATE':
        if (!operation.id) throw new Error('Document ID is required for UPDATE operation');
        if (!db) throw new Error('Database not initialized');
        result = await updateDoc(doc(db, operation.collection, operation.id), operation.data);
        break;

      case 'DELETE':
        if (!operation.id) throw new Error('Document ID is required for DELETE operation');
        if (!db) throw new Error('Database not initialized');
        result = await deleteDoc(doc(db, operation.collection, operation.id));
        break;

      case 'CUSTOM':
      default:
        if (!operation.customOperation) throw new Error('Custom operation function is required');
        result = await operation.customOperation();
    }

    // Operation succeeded, remove from queue
    operationQueue.shift();
    operation.resolve(result);

    // Process next operation
    isProcessing = false;
    processQueue();

  } catch (error) {
    console.error('Operation failed:', error);

    // Check if we should retry
    if (operation.retryCount < MAX_RETRIES) {
      // Exponential backoff
      const delay = RETRY_DELAY * Math.pow(2, operation.retryCount);
      operation.retryCount++;

      console.log(`Retrying operation in ${delay}ms (${operation.retryCount}/${MAX_RETRIES})`);

      setTimeout(() => {
        isProcessing = false;
        processQueue();
      }, delay);

    } else {
      // Max retries reached, give up
      console.error('Max retries reached, operation failed:', operation);
      operationQueue.shift();
      operation.reject(error);
      isProcessing = false;
      processQueue();
    }
  }
};

/**
 * Queue a Firestore document set operation
 */
export const queueSetDocument = <T>(
  collection: string,
  id: string,
  data: T
) => {
  return queueOperation(
    () => {
      if (!db) throw new Error('Database not initialized');
      return setDoc(doc(db, collection, id), data as any, { merge: true });
    },
    { collection, id, data, type: 'SET' }
  );
};

/**
 * Queue a Firestore document update operation
 */
export const queueUpdateDocument = (
  collection: string,
  id: string,
  data: any
) => {
  return queueOperation(
    () => {
      if (!db) throw new Error('Database not initialized');
      return updateDoc(doc(db, collection, id), data);
    },
    { collection, id, data, type: 'UPDATE' }
  );
};

/**
 * Queue a Firestore document delete operation
 */
export const queueDeleteDocument = (collection: string, id: string) => {
  return queueOperation(
    () => {
      if (!db) throw new Error('Database not initialized');
      return deleteDoc(doc(db, collection, id));
    },
    { collection, id, type: 'DELETE' }
  );
};

/**
 * Get the current queue status
 */
export const getQueueStatus = () => ({
  isOnline,
  isProcessing,
  queueLength: operationQueue.length,
  pendingOperations: operationQueue.map(op => ({
    type: op.type,
    collection: op.collection,
    id: op.id,
    retryCount: op.retryCount,
    timestamp: op.timestamp,
  })),
});

// Export Firestore instance for direct access if needed
export { db };

